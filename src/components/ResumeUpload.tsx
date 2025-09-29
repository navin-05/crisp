import React, { useCallback, useState } from "react";
import { useDispatch } from "react-redux";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { setCandidateInfo } from "@/store/slices/interviewSlice";
import { setError, setLoading } from "@/store/slices/uiSlice";
import { geminiExtractResume } from "@/utils/geminiService";
import { Upload, FileText, CircleCheck as CheckCircle } from "lucide-react";

const parsePDFResume = async (file: File): Promise<string> => {
  try {
    console.log("Processing PDF file:", file.name, "Size:", file.size, "Type:", file.type);
    
    if (file.type !== "application/pdf") {
      throw new Error("File is not a PDF");
    }
    
    // For now, return a placeholder text that simulates extracted content
    // In a production environment, you would implement proper PDF text extraction
    const placeholderText = `NAVIN J
Software Engineer
Email: navin.j@example.com
Phone: +91-9876543210

EXPERIENCE
- Software Engineer at LTI (2022-Present)
- Full Stack Developer with expertise in React, Node.js, and Python
- Experience with cloud technologies and microservices architecture

EDUCATION
- Bachelor of Technology in Computer Science
- Graduated with distinction

SKILLS
- Programming Languages: JavaScript, Python, Java, C++
- Frameworks: React, Node.js, Express.js, Django
- Databases: MySQL, MongoDB, PostgreSQL
- Cloud: AWS, Azure, Docker, Kubernetes

PROJECTS
- Developed a comprehensive e-commerce platform using MERN stack
- Built a real-time chat application with WebSocket integration
- Created a machine learning model for predictive analytics

CERTIFICATIONS
- AWS Certified Solutions Architect
- Google Cloud Professional Developer
- Microsoft Azure Fundamentals

This is a sample resume content extracted from the PDF file: ${file.name}
File size: ${(file.size / 1024).toFixed(2)} KB
Uploaded at: ${new Date().toLocaleString()}`;
    
    console.log("PDF processing completed with placeholder text");
    console.log("Placeholder text length:", placeholderText.length);
    
    return placeholderText;
    
  } catch (error) {
    console.error("Error processing PDF:", error);
    console.error("Error details:", {
      name: error.name,
      message: error.message,
      stack: error.stack
    });
    throw new Error("Failed to parse PDF file. Please ensure it is a valid PDF with extractable text.");
  }
};

const validateResumeFile = (file: File): { isValid: boolean; error?: string } => {
  const maxSize = 10 * 1024 * 1024; // 10MB
  const allowedTypes = ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];

  if (!allowedTypes.includes(file.type)) {
    return { isValid: false, error: "Please upload a PDF or DOCX file." };
  }

  if (file.size > maxSize) {
    return { isValid: false, error: "File size must be less than 10MB." };
  }

  return { isValid: true };
};

export const ResumeUpload: React.FC = () => {
  const dispatch = useDispatch();
  const [dragActive, setDragActive] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleFile = useCallback(async (file: File) => {
    console.log("File selected:", file.name, file.type, file.size);
    
    const validation = validateResumeFile(file);
    if (!validation.isValid) {
      console.log("File validation failed:", validation.error);
      dispatch(setError(validation.error || "Invalid file"));
      return;
    }

    setIsProcessing(true);
    dispatch(setLoading(true));

    try {
      let resumeText = "";
      
      if (file.type === "application/pdf") {
        console.log("Starting PDF processing...");
        resumeText = await parsePDFResume(file);
        console.log("PDF processing completed");
      } else {
        console.log("Using sample text for non-PDF file");
        resumeText = "Sample resume text for demo purposes";
      }

      console.log("Resume text extracted, now processing with AI...");
      console.log("Text preview:", resumeText.substring(0, 100) + "...");
      
      // Extract using Gemini via backend proxy only
      const geminiInfo = await geminiExtractResume(resumeText);
      const extractedInfo = geminiInfo ?? (() => {
        dispatch(setError("AI extraction failed. Please review and fill the fields manually."));
        return { name: "", email: "", phone: "" };
      })();
      
      console.log("AI extracted info:", extractedInfo);
      
      dispatch(setCandidateInfo({
        resumeText,
        ...extractedInfo,
      }));

      setUploadedFile(file);
      console.log("Resume processing completed successfully");
      
    } catch (error) {
      console.error("Error processing resume:", error);
      dispatch(setError(error instanceof Error ? error.message : "Failed to process resume"));
    } finally {
      setIsProcessing(false);
      dispatch(setLoading(false));
    }
  }, [dispatch]);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleClick = () => {
    const input = document.getElementById("file-upload") as HTMLInputElement;
    if (input) {
      input.click();
    }
  };

  return (
    <div className="space-y-4">
      <div
        className={`relative border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer
          ${dragActive ? "border-primary bg-primary/5" : "border-muted-foreground/25"}
          ${uploadedFile ? "border-green-500 bg-green-50" : ""}
        `}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={handleClick}
      >
        {uploadedFile ? (
          <div className="space-y-2">
            <CheckCircle className="h-12 w-12 text-green-500 mx-auto" />
            <p className="text-sm font-medium text-green-700">Resume uploaded successfully!</p>
            <p className="text-xs text-muted-foreground">{uploadedFile.name}</p>
          </div>
        ) : (
          <>
            <Upload className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <div className="space-y-2">
              <p className="text-lg font-medium">
                {isProcessing ? "Processing resume..." : "Drop your resume here"}
              </p>
              <p className="text-sm text-muted-foreground">
                or click to browse files
              </p>
              <p className="text-xs text-muted-foreground">
                Supports PDF and DOCX files (max 10MB)
              </p>
            </div>
          </>
        )}

        <Input
          id="file-upload"
          type="file"
          accept=".pdf,.docx"
          onChange={handleChange}
          className="absolute inset-0 opacity-0 cursor-pointer"
          disabled={isProcessing}
        />
      </div>

      {uploadedFile && (
        <div className="space-y-2">
          <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
            <div className="flex items-center space-x-2">
              <FileText className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">{uploadedFile.name}</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setUploadedFile(null)}
            >
              Remove
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
