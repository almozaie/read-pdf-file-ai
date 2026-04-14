import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Book AI — Local PDF Summarizer & Quiz Generator",
  description: "Summarize books and generate quizzes from PDFs using Ollama. 100% local.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased bg-gray-50 text-gray-900">
        {children}
      </body>
    </html>
  );
}
