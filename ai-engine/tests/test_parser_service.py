import unittest
from unittest.mock import patch

from app.services import parser_service
from app.services.parser_service import parse_resume_from_text


class FakeResumeNer:
    def predict_entities(self, text, labels, threshold):
        self.asserted_labels = labels
        return [
            {"text": "Kubernetes", "label": "skill"},
            {"text": "5 years at Acme Corp", "label": "work experience"},
            {"text": "M.Sc. Computer Science", "label": "education"},
            {"text": "AWS Certified Solutions Architect", "label": "certification"},
            {"text": "Platform Engineer", "label": "job title"},
            {"text": "Acme Corp", "label": "organization"},
        ]


class ParserServiceTestCase(unittest.TestCase):
    def test_parse_resume_from_text_returns_entities(self):
        text = """
        John Doe
        john@example.com
        Senior Software Engineer

        Skills
        Python, Java, Spring Boot, Docker

        Experience
        Senior Software Engineer at Google from 2020 to 2023

        Education
        B.Tech in Computer Science, IIT Delhi

        Certifications
        AWS Certified Developer
        """

        # The established parser remains the fallback if the optional model is
        # unavailable (for example, during first deployment or offline use).
        with patch.object(parser_service, "_load_transformer_ner_model", return_value=None):
            parsed = parse_resume_from_text(text)

        self.assertIn("entities", parsed)
        self.assertIn("skills", parsed["entities"])
        self.assertIn("experience", parsed["entities"])
        self.assertIn("education", parsed["entities"])
        self.assertIn("certifications", parsed["entities"])
        self.assertIn("job_titles", parsed["entities"])
        self.assertIn("organizations", parsed["entities"])

        self.assertTrue(parsed["entities"]["skills"])
        self.assertTrue(parsed["entities"]["experience"])
        self.assertTrue(parsed["entities"]["education"])
        self.assertTrue(parsed["entities"]["certifications"])
        self.assertTrue(parsed["entities"]["job_titles"])
        self.assertTrue(parsed["entities"]["organizations"])

    def test_transformer_ner_enriches_all_supported_entity_categories(self):
        with patch.object(parser_service, "_load_transformer_ner_model", return_value=FakeResumeNer()):
            parsed = parse_resume_from_text("Taylor worked at Acme Corp as a Platform Engineer.")

        entities = parsed["entities"]
        self.assertIn("Kubernetes", entities["skills"])
        self.assertIn("5 years at Acme Corp", entities["experience"])
        self.assertIn("M.Sc. Computer Science", entities["education"])
        self.assertIn("AWS Certified Solutions Architect", entities["certifications"])
        self.assertIn("Platform Engineer", entities["job_titles"])
        self.assertIn("Acme Corp", entities["organizations"])

    def test_reanalyze_api_keeps_the_existing_extraction_contract(self):
        # This exercises the public Flask endpoint, not only the parser helper.
        # NLTK/model downloads are deliberately disabled for a deterministic
        # offline test; the existing parser is expected to serve as fallback.
        with patch("app._download_nltk_data"), \
             patch.object(parser_service, "_load_transformer_ner_model", return_value=None):
            from app import create_app
            client = create_app().test_client()
            response = client.post("/api/resume/reanalyze", json={
                "raw_text": """
                Jordan Lee\n
                Skills\nPython, Docker\n
                Experience\nSoftware Engineer at Acme Corp\n
                Education\nB.Sc. Computer Science\n
                Certifications\nAWS Certified Developer
                """
            })

        self.assertEqual(response.status_code, 200)
        parsed = response.get_json()["parsed"]
        self.assertEqual(set(parsed["entities"]), {
            "skills", "experience", "education", "certifications",
            "job_titles", "organizations",
        })


if __name__ == "__main__":
    unittest.main()
