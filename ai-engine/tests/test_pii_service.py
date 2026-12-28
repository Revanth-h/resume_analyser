import unittest

from app.services.pii_service import build_scoring_context


class PiiScoringContextTestCase(unittest.TestCase):
    def test_removes_non_qualification_pii_but_retains_qualifications(self):
        resume = """
        Jane Doe
        Address: 12 Park Street, Chennai
        Phone: +91 98765 43210 | jane.doe@example.com
        Gender: Female
        Age: 27
        [Photo]
        Skills: Python, Docker, SQL
        Experience: 5 years of software engineering experience
        Education: B.Tech Computer Science
        Projects: Built a Kubernetes deployment platform
        """
        context = build_scoring_context(resume).lower()
        for excluded in ("jane doe", "park street", "98765", "@example", "female", "age: 27", "photo"):
            self.assertNotIn(excluded, context)
        for qualification in ("python", "5 years", "b.tech", "kubernetes"):
            self.assertIn(qualification, context)


if __name__ == "__main__":
    unittest.main()
