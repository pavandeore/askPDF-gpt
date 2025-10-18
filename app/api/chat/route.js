import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import { v4 as uuidv4 } from "uuid";
import PDFParser from "pdf2json";
import os from "os";
import path from "path";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(req) {
  try {
    console.log("POST request received at /api/chat");
    const formData = await req.formData();
    console.log("Form data received");

    const uploadedFile = formData.get("file");
    const question = formData.get("question");

    console.log("Uploaded file:", uploadedFile?.name);
    console.log("Question:", question);

    if (!uploadedFile || !question) {
      console.error("Missing file or question");
      return new NextResponse(
        JSON.stringify({ error: "PDF file and question are required" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    if (!(uploadedFile instanceof File)) {
      console.error("Invalid file format");
      return new NextResponse(
        JSON.stringify({ error: "Invalid file format" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    // Validate file type
    if (uploadedFile.type !== "application/pdf") {
      return new NextResponse(
        JSON.stringify({ error: "Please upload a PDF file" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    // Validate file size (5MB)
    if (uploadedFile.size > 5 * 1024 * 1024) {
      return new NextResponse(
        JSON.stringify({ error: "File size must be less than 5MB" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    // Create temporary file
    const fileName = uuidv4();
    const tempDir = os.tmpdir();
    const tempFilePath = path.join(tempDir, `${fileName}.pdf`);
    console.log("Temporary file path:", tempFilePath);

    // Convert ArrayBuffer to Buffer and save the file
    const fileBuffer = Buffer.from(await uploadedFile.arrayBuffer());
    await fs.writeFile(tempFilePath, fileBuffer);
    console.log("File saved to temporary path");

    // Parse PDF text
    const parsedText = await new Promise((resolve, reject) => {
      const pdfParser = new PDFParser(null, true);
      console.log("Initializing PDF parser");

      pdfParser.on("pdfParser_dataError", (errData) => {
        console.error("PDF Parsing Error:", errData.parserError);
        reject(new Error("Error parsing PDF"));
      });

      pdfParser.on("pdfParser_dataReady", () => {
        console.log("PDF parsing completed");
        const text = pdfParser.getRawTextContent();
        resolve(text);
      });

      pdfParser.loadPDF(tempFilePath);
    });

    console.log("PDF text extracted successfully");
    
    // Clean up temporary file
    try {
      await fs.unlink(tempFilePath);
      console.log("Temporary file cleaned up");
    } catch (cleanupError) {
      console.warn("Could not delete temporary file:", cleanupError);
    }

    if (!parsedText || !parsedText.trim()) {
      return new NextResponse(
        JSON.stringify({ error: "No text could be extracted from the PDF" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    console.log("Parsed text length:", parsedText.length);

    // Truncate text if it's too long for OpenAI context
    const truncatedText = parsedText.length > 12000 
      ? parsedText.substring(0, 12000) + "... [content truncated]"
      : parsedText;

    // Call OpenAI API
    console.log("Calling OpenAI API...");
    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: `You are a helpful assistant that answers questions based strictly on the provided document content. 
          Follow these rules:
          1. Answer using ONLY the information from the document
          2. If the answer cannot be found in the document, say "I cannot find this information in the document."
          3. Do not use any external knowledge
          4. Be concise and accurate`
        },
        {
          role: "user",
          content: `Document content: ${truncatedText}\n\nQuestion: ${question}`
        }
      ],
      max_tokens: 500,
      temperature: 0.3,
    });

    const answer = completion.choices[0].message.content;
    console.log("OpenAI response received");

    return new NextResponse(
      JSON.stringify({ 
        answer,
        textLength: parsedText.length
      }),
      { 
        status: 200, 
        headers: { "Content-Type": "application/json" } 
      }
    );

  } catch (error) {
    console.error("Error in /api/chat:", error);
    
    // Clean up temporary file in case of error
    try {
      const tempFilePath = path.join(os.tmpdir(), `${uuidv4()}.pdf`);
      await fs.unlink(tempFilePath);
    } catch (cleanupError) {
      // Ignore cleanup errors
    }

    let errorMessage = "Internal server error";
    let statusCode = 500;

    if (error.message?.includes("PDF") || error.message?.includes("parsing")) {
      errorMessage = "Error reading PDF file. The file may be corrupted or password protected.";
      statusCode = 400;
    } else if (error.code === 'invalid_api_key' || error.message?.includes('API key')) {
      errorMessage = "OpenAI API key is invalid or missing. Please check your .env.local file.";
      statusCode = 500;
    } else if (error.message?.includes('context length')) {
      errorMessage = "The PDF is too long to process. Please try a shorter document.";
      statusCode = 400;
    }

    return new NextResponse(
      JSON.stringify({ error: errorMessage }),
      {
        status: statusCode,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}