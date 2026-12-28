package com.resumeanalyser.service;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.apache.poi.xwpf.usermodel.XWPFParagraph;
import org.apache.poi.xwpf.usermodel.XWPFRun;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class ResumeExportService {
    private static final float MARGIN = 54;
    private static final float BODY_SIZE = 10.5f;
    private static final float LEADING = 14;
    private static final List<String> ORDER = List.of(
            "objective", "education", "skills", "projects", "certifications", "interests", "personal_details");

    private final ResumeService resumeService;

    public ResumeExportService(ResumeService resumeService) {
        this.resumeService = resumeService;
    }

    public byte[] exportPdf(Long resumeId) throws Exception {
        Map<String, Object> analysis = resumeService.getAnalysis(resumeId);
        return renderPdf(buildResume(analysis), analysis);
    }

    public byte[] exportDocx(Long resumeId) throws Exception {
        Map<String, Object> analysis = resumeService.getAnalysis(resumeId);
        return renderDocx(buildResume(analysis), analysis);
    }

    private byte[] renderPdf(List<Section> sections, Map<String, Object> analysis) throws IOException {
        try (PDDocument document = new PDDocument(); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            PdfCursor cursor = new PdfCursor(document);
            renderHeaderPdf(cursor, analysis);
            for (Section section : sections) {
                if (section.lines.isEmpty()) continue;
                renderHeadingPdf(section.title, cursor);
                for (String line : section.lines) renderLinePdf(line, cursor);
                cursor.y -= 7;
            }
            cursor.close();
            document.save(output);
            return output.toByteArray();
        }
    }

    private byte[] renderDocx(List<Section> sections, Map<String, Object> analysis) throws IOException {
        try (XWPFDocument document = new XWPFDocument(); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            renderHeaderDocx(document, analysis);
            for (Section section : sections) {
                if (section.lines.isEmpty()) continue;
                XWPFParagraph heading = document.createParagraph();
                heading.setSpacingBefore(120);
                heading.setSpacingAfter(80);
                XWPFRun headingRun = heading.createRun();
                headingRun.setFontFamily("Arial");
                headingRun.setBold(true);
                headingRun.setFontSize(13);
                headingRun.setText(section.title);
                for (String line : section.lines) renderLineDocx(document, line);
            }
            document.write(output);
            return output.toByteArray();
        }
    }

    private void renderHeaderPdf(PdfCursor cursor, Map<String, Object> analysis) throws IOException {
        Map<String, Object> parsed = map(analysis.get("parsed"));
        String name = text(parsed.get("name"), text(analysis.get("name"), "Candidate"));
        cursor.ensureSpace(54);
        cursor.stream.beginText();
        cursor.stream.setFont(PDType1Font.HELVETICA_BOLD, 18);
        cursor.stream.newLineAtOffset(MARGIN, cursor.y);
        cursor.stream.showText(pdfText(name));
        cursor.stream.endText();
        cursor.y -= 23;

        List<String> contact = new ArrayList<>();
        addContact(contact, parsed.get("email"), analysis.get("email"));
        addContact(contact, parsed.get("phone"), analysis.get("phone"));
        Object links = parsed.get("links") != null ? parsed.get("links") : analysis.get("links");
        if (links instanceof List<?> list) for (Object link : list) if (!text(link, "").isBlank()) contact.add(text(link, ""));
        if (!contact.isEmpty()) {
            renderLinePdf(String.join(" | ", contact), cursor);
        }
        cursor.y -= 8;
    }

    private void renderHeaderDocx(XWPFDocument document, Map<String, Object> analysis) {
        Map<String, Object> parsed = map(analysis.get("parsed"));
        XWPFParagraph name = document.createParagraph();
        XWPFRun nameRun = name.createRun();
        nameRun.setFontFamily("Arial"); nameRun.setBold(true); nameRun.setFontSize(18);
        nameRun.setText(text(parsed.get("name"), text(analysis.get("name"), "Candidate")));
        List<String> contact = new ArrayList<>();
        addContact(contact, parsed.get("email"), analysis.get("email"));
        addContact(contact, parsed.get("phone"), analysis.get("phone"));
        Object links = parsed.get("links") != null ? parsed.get("links") : analysis.get("links");
        if (links instanceof List<?> list) for (Object link : list) if (!text(link, "").isBlank()) contact.add(text(link, ""));
        if (!contact.isEmpty()) {
            XWPFParagraph p = document.createParagraph(); p.setSpacingAfter(120);
            XWPFRun r = p.createRun(); r.setFontFamily("Arial"); r.setFontSize(10); r.setText(String.join(" | ", contact));
        }
    }

    private void renderHeadingPdf(String title, PdfCursor cursor) throws IOException {
        cursor.ensureSpace(25);
        cursor.stream.beginText(); cursor.stream.setFont(PDType1Font.HELVETICA_BOLD, 13);
        cursor.stream.newLineAtOffset(MARGIN, cursor.y); cursor.stream.showText(title); cursor.stream.endText();
        cursor.y -= 19;
    }

    private void renderLinePdf(String line, PdfCursor cursor) throws IOException {
        String trimmed = line == null ? "" : line.trim();
        if (trimmed.isBlank()) { cursor.y -= 5; return; }
        boolean bullet = isBullet(trimmed);
        String content = bullet ? stripBullet(trimmed) : trimmed;
        float indent = bullet ? 16 : 0;
        List<String> wrapped = wrap(content, BODY_SIZE, cursor.maxWidth - indent);
        for (int i = 0; i < wrapped.size(); i++) {
            cursor.ensureSpace(LEADING);
            cursor.stream.beginText(); cursor.stream.setFont(PDType1Font.HELVETICA, BODY_SIZE);
            cursor.stream.newLineAtOffset(MARGIN + indent, cursor.y);
            cursor.stream.showText(pdfText(bullet && i == 0 ? "- " + wrapped.get(i) : wrapped.get(i)));
            cursor.stream.endText(); cursor.y -= LEADING;
        }
    }

    private void renderLineDocx(XWPFDocument document, String line) {
        String trimmed = line == null ? "" : line.trim();
        if (trimmed.isBlank()) return;
        boolean bullet = isBullet(trimmed);
        XWPFParagraph p = document.createParagraph(); p.setSpacingAfter(60);
        if (bullet) p.setIndentationLeft(360);
        XWPFRun r = p.createRun(); r.setFontFamily("Arial"); r.setFontSize(10);
        r.setText(bullet ? "• " + stripBullet(trimmed) : trimmed);
    }

    /** Builds one structured section per key. Raw text is authoritative for edits; parsed sections are fallback only. */
    private List<Section> buildResume(Map<String, Object> analysis) {
        String raw = text(analysis.get("raw_text"), text(map(analysis.get("parsed")).get("raw_text"), ""));
        Map<String, List<String>> current = parseStructuredText(raw);
        Map<String, Object> parsed = map(analysis.get("parsed"));
        Map<String, List<String>> original = normalizeOriginalSections(map(parsed.get("sections")));
        List<Section> result = new ArrayList<>();
        for (String key : ORDER) {
            List<String> lines = current.size() >= 3 ? current.getOrDefault(key, List.of()) : List.of();
            if (lines.isEmpty()) lines = original.getOrDefault(key, List.of());
            result.add(new Section(key, title(key), cleanLines(lines, title(key))));
        }
        return result;
    }

    private Map<String, List<String>> normalizeOriginalSections(Map<String, Object> original) {
        Map<String, List<String>> result = new LinkedHashMap<>();
        result.put("objective", stringList(original.get("objective")));
        if (result.get("objective").isEmpty()) result.put("objective", stringList(original.get("summary")));
        for (String key : List.of("education", "skills", "projects")) result.put(key, stringList(original.get(key)));
        List<String> certifications = stringList(original.get("certifications"));
        List<String> interests = stringList(original.get("interests"));
        List<String> personal = stringList(original.get("personal_details"));
        splitEmbeddedSections(certifications, certifications, interests, personal);
        result.put("certifications", certifications);
        result.put("interests", interests);
        result.put("personal_details", personal);
        return result;
    }

    private void splitEmbeddedSections(List<String> source, List<String> certifications, List<String> interests, List<String> personal) {
        List<String> captured = new ArrayList<>(source);
        certifications.clear(); interests.clear(); personal.clear();
        List<String> target = certifications;
        for (String line : captured) {
            String key = sectionKey(line);
            if (key != null && key.equals("interests")) { target = interests; continue; }
            if (key != null && key.equals("personal_details")) { target = personal; continue; }
            if (key == null) target.add(line);
        }
    }

    private Map<String, List<String>> parseStructuredText(String raw) {
        Map<String, List<String>> sections = new LinkedHashMap<>();
        String current = null;
        for (String rawLine : raw.replace("\r\n", "\n").replace('\r', '\n').split("\n", -1)) {
            String key = sectionKey(rawLine);
            if (key != null) { current = key; sections.computeIfAbsent(key, ignored -> new ArrayList<>()); continue; }
            if (current != null) sections.get(current).add(rawLine);
        }
        return sections;
    }

    private List<String> cleanLines(List<String> lines, String heading) {
        List<String> cleaned = new ArrayList<>();
        LinkedHashSet<String> seen = new LinkedHashSet<>();
        for (String line : lines) {
            if (line != null && !line.trim().equalsIgnoreCase(heading)
                    && (line.isBlank() || seen.add(line.trim()))) cleaned.add(line);
        }
        while (!cleaned.isEmpty() && cleaned.get(0).isBlank()) cleaned.remove(0);
        while (!cleaned.isEmpty() && cleaned.get(cleaned.size() - 1).isBlank()) cleaned.remove(cleaned.size() - 1);
        return cleaned;
    }

    private String sectionKey(String line) {
        String n = normalize(line);
        if (n.isBlank()) return null;
        if (List.of("career objective", "objective", "summary", "profile", "career summary").contains(n)) return "objective";
        if (List.of("education", "academic", "academic background", "qualifications").contains(n)) return "education";
        if (List.of("technical skills", "skills", "skill set", "technical competencies", "core competencies").contains(n)) return "skills";
        if (List.of("projects", "personal projects", "project", "project experience").contains(n)) return "projects";
        if (List.of("certifications", "certificates", "achievements", "awards", "certifications & achievements", "certifications and achievements").contains(n)) return "certifications";
        if (List.of("technical interests", "interests", "areas of interest", "technical interest").contains(n)) return "interests";
        if (List.of("personal details", "personal information", "details").contains(n)) return "personal_details";
        return null;
    }

    private String normalize(String value) { return value == null ? "" : value.trim().toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9& ]", " ").replaceAll("\\s+", " ").trim(); }
    private String title(String key) { return switch (key) { case "objective" -> "Career Objective"; case "education" -> "Education"; case "skills" -> "Technical Skills"; case "projects" -> "Projects"; case "certifications" -> "Certifications & Achievements"; case "interests" -> "Technical Interests"; case "personal_details" -> "Personal Details"; default -> key; }; }
    private boolean isBullet(String line) { return line.matches("^(?:[•\\u2022\\-*+]\\s+|\\d+[.)]\\s+).*"); }
    private String stripBullet(String line) { return line.replaceFirst("^(?:[•\\u2022\\-*+]\\s+|\\d+[.)]\\s+)", "").trim(); }
    private String pdfText(String value) { return value.replace('•', '-').replace('–', '-').replace('—', '-').replaceAll("[^\\x20-\\x7E]", "?"); }
    private List<String> wrap(String line, float size, float maxWidth) throws IOException { List<String> out = new ArrayList<>(); StringBuilder current = new StringBuilder(); for (String word : line.split("\\s+")) { String candidate = current.isEmpty() ? word : current + " " + word; if (!current.isEmpty() && PDType1Font.HELVETICA.getStringWidth(pdfText(candidate)) / 1000 * size > maxWidth) { out.add(current.toString()); current = new StringBuilder(word); } else current = new StringBuilder(candidate); } if (!current.isEmpty()) out.add(current.toString()); return out.isEmpty() ? List.of("") : out; }
    private Map<String, Object> map(Object value) { return value instanceof Map<?, ?> m ? (Map<String, Object>) m : Map.of(); }
    private List<String> stringList(Object value) { List<String> out = new ArrayList<>(); if (value instanceof List<?> list) for (Object item : list) if (item != null) out.add(item.toString()); return out; }
    private String text(Object value, String fallback) { return value == null || value.toString().isBlank() ? fallback : value.toString(); }
    private void addContact(List<String> target, Object primary, Object fallback) { String value = text(primary, text(fallback, "")); if (!value.isBlank() && !target.contains(value)) target.add(value); }

    private static final class Section { final String key, title; final List<String> lines; Section(String key, String title, List<String> lines) { this.key = key; this.title = title; this.lines = lines; } }
    private static final class PdfCursor {
        final PDDocument document; PDPageContentStream stream; float y; final float maxWidth = PDRectangle.LETTER.getWidth() - 2 * MARGIN;
        PdfCursor(PDDocument document) throws IOException { this.document = document; addPage(); }
        void ensureSpace(float height) throws IOException { if (y - height < MARGIN) addPage(); }
        void addPage() throws IOException { if (stream != null) stream.close(); PDPage page = new PDPage(PDRectangle.LETTER); document.addPage(page); stream = new PDPageContentStream(document, page); y = page.getMediaBox().getHeight() - MARGIN; }
        void close() throws IOException { if (stream != null) stream.close(); }
    }
}
