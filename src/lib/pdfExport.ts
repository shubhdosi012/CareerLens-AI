import { jsPDF } from "jspdf";
import type { ResumeAnalysisResult, ResumeBuilderData } from "@/types/career";

export function exportAnalysisReportPdf(analysis: ResumeAnalysisResult): void {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 42;
  const maxWidth = pageWidth - margin * 2;
  let y = 48;

  const ensureSpace = (needed = 40) => {
    if (y + needed > 790) {
      doc.addPage();
      y = 48;
    }
  };

  const addWrapped = (text: string, size = 10, color: [number, number, number] = [51, 65, 85], bold = false) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(color[0], color[1], color[2]);
    const lines = doc.splitTextToSize(text, maxWidth) as string[];
    for (const line of lines) {
      ensureSpace(size + 8);
      doc.text(line, margin, y);
      y += size + 5;
    }
  };

  // Header Banner
  doc.setFillColor(13, 18, 36);
  doc.rect(0, 0, pageWidth, 88, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text("CareerLens AI — Resume Analysis Report", margin, 38);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(180, 195, 230);
  doc.text(
    `File: ${analysis.fileName}  |  Target: ${analysis.targetRole} (${analysis.experienceLevel})`,
    margin,
    58
  );
  doc.text(`Mode: ${analysis.modeLabel}`, margin, 74);

  y = 116;
  addWrapped(`ATS Compatibility Score: ${analysis.atsScore} / 100`, 15, [79, 70, 229], true);
  y += 2;
  addWrapped(analysis.scoreExplanation, 10, [51, 65, 85]);
  y += 10;

  addWrapped("Category Breakdown", 12, [15, 23, 42], true);
  for (const cat of analysis.categoryScores) {
    addWrapped(`• ${cat.category}: ${cat.score}/${cat.maxScore} — ${cat.summary}`, 10);
  }
  y += 10;

  addWrapped("Skills Summary", 12, [15, 23, 42], true);
  addWrapped(`Detected: ${analysis.detectedSkills.join(", ") || "None"}`, 10);
  addWrapped(`Matching Role Keywords: ${analysis.matchingSkills.join(", ") || "None"}`, 10);
  addWrapped(`Missing / Suggested Keywords: ${analysis.missingSkills.join(", ") || "None"}`, 10);
  y += 10;

  addWrapped("Improved Summary Suggestion", 12, [15, 23, 42], true);
  addWrapped(analysis.improvedSummary, 10);
  y += 10;

  addWrapped("Bullet Point Improvements", 12, [15, 23, 42], true);
  for (const item of analysis.bulletImprovements) {
    addWrapped(`Original: ${item.original}`, 9.5, [100, 116, 139]);
    addWrapped(`Improved: ${item.improved}`, 10, [15, 23, 42], true);
    y += 4;
  }

  y += 6;
  addWrapped("Actionable Recommendations", 12, [15, 23, 42], true);
  analysis.actionableRecommendations.forEach((rec, i) => {
    addWrapped(`${i + 1}. ${rec}`, 10);
  });

  const safeName = analysis.fileName.replace(/\.[^.]+$/, "").replace(/[^a-z0-9-_]/gi, "_");
  doc.save(`CareerLens_Analysis_${safeName}.pdf`);
}

export function exportResumePdf(resume: ResumeBuilderData): void {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 52;

  const ensureSpace = (needed = 36) => {
    if (y + needed > 790) {
      doc.addPage();
      y = 48;
    }
  };

  const addText = (
    text: string,
    size = 10,
    color: [number, number, number] = [30, 41, 59],
    bold = false,
    gap = 4
  ) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(color[0], color[1], color[2]);
    const lines = doc.splitTextToSize(text, maxWidth) as string[];
    for (const line of lines) {
      ensureSpace(size + 8);
      doc.text(line, margin, y);
      y += size + gap;
    }
  };

  const addSectionTitle = (title: string) => {
    ensureSpace(34);
    y += 8;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(79, 70, 229);
    doc.text(title.toUpperCase(), margin, y);
    y += 5;
    doc.setDrawColor(203, 213, 225);
    doc.line(margin, y, pageWidth - margin, y);
    y += 14;
  };

  addText(resume.fullName || "Your Name", 20, [15, 23, 42], true, 6);
  addText(resume.headline || "Target Role", 11.5, [79, 70, 229], true, 4);
  const contactLine = [resume.email, resume.phone, resume.location, resume.website]
    .filter(Boolean)
    .join("  •  ");
  if (contactLine) {
    addText(contactLine, 9.5, [100, 116, 139], false, 6);
  }

  if (resume.summary.trim()) {
    addSectionTitle("Professional Summary");
    addText(resume.summary, 10, [30, 41, 59]);
  }

  if (resume.skills.length > 0) {
    addSectionTitle("Skills");
    addText(resume.skills.join("  •  "), 10, [30, 41, 59]);
  }

  if (resume.experience.length > 0) {
    addSectionTitle("Experience");
    for (const exp of resume.experience) {
      ensureSpace(44);
      addText(`${exp.role} — ${exp.company}`, 11, [15, 23, 42], true, 3);
      addText(`${exp.period}${exp.location ? ` | ${exp.location}` : ""}`, 9, [100, 116, 139], false, 4);
      for (const bullet of exp.bullets.filter((b) => b.trim())) {
        addText(`• ${bullet}`, 10, [30, 41, 59], false, 3.5);
      }
      y += 6;
    }
  }

  if (resume.projects.length > 0) {
    addSectionTitle("Projects");
    for (const proj of resume.projects) {
      ensureSpace(36);
      addText(`${proj.name}${proj.techStack ? ` (${proj.techStack})` : ""}`, 10.5, [15, 23, 42], true, 3);
      if (proj.description.trim()) {
        addText(proj.description, 10, [30, 41, 59], false, 4);
      }
      y += 4;
    }
  }

  if (resume.education.length > 0) {
    addSectionTitle("Education");
    for (const edu of resume.education) {
      ensureSpace(32);
      addText(`${edu.degree} — ${edu.institution}`, 10.5, [15, 23, 42], true, 3);
      addText(`${edu.period}${edu.details ? ` | ${edu.details}` : ""}`, 9.5, [100, 116, 139], false, 4);
    }
  }

  const cleanFile = (resume.fullName || "Resume").replace(/[^a-z0-9-_]/gi, "_");
  doc.save(`${cleanFile}_${resume.template}.pdf`);
}
