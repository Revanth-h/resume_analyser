import unittest
from unittest.mock import patch

from app.routes import analysis_routes


class JobMatchPiiBoundaryTestCase(unittest.TestCase):
    def test_job_match_sends_only_pii_free_text_to_scoring(self):
        captured = {}

        def semantic_score(scoring_text, job_description):
            captured["text"] = scoring_text.lower()
            return {"semantic_score": 50.0, "method": "test", "matched_phrases": []}

        with patch("app._download_nltk_data"), \
             patch.object(analysis_routes, "compute_semantic_similarity", side_effect=semantic_score):
            from app import create_app
            response = create_app().test_client().post("/api/analysis/job-match", json={
                "resume_text": """
                    Jane Doe
                    Address: 12 Park Street, Chennai
                    Phone: +91 98765 43210 | jane.doe@example.com
                    Gender: Female
                    Skills: Python, Docker
                    Experience: 5 years of software engineering experience
                """,
                "job_description": "Python engineer with Docker and 3 years of experience",
            })

        self.assertEqual(response.status_code, 200)
        self.assertIn("python", captured["text"])
        self.assertIn("docker", captured["text"])
        for pii in ("jane doe", "park street", "98765", "@example", "female"):
            self.assertNotIn(pii, captured["text"])


if __name__ == "__main__":
    unittest.main()
