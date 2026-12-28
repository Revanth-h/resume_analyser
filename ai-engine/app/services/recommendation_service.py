import json
import re
import ssl
import urllib.parse
import urllib.request
from urllib.error import HTTPError, URLError

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from .skill_database import ROLE_SKILLS, COURSES

CAREER_GUIDANCE_DB = {
    "Software Engineer": {
        "salary_range": "₹8 - ₹22 LPA ($85k - $140k)",
        "growth_outlook": "High Demand (+25% annual hiring growth)",
        "roadmap": {
            "month1": "Master Data Structures & Algorithms (Arrays, HashMaps, Trees, System Design basics).",
            "month2": "Build a scalable full-stack application with RESTful APIs, database index optimization, and unit testing.",
            "month3": "Apply to software developer roles; practice LeetCode medium questions and mock technical interviews."
        },
        "project_idea": "E-Commerce Microservices Platform: Multi-container backend API with Docker, PostgreSQL, JWT auth, and Redis caching.",
        "interview_questions": [
            "Explain the difference between process and thread. How does JVM manage memory?",
            "How do you handle database connection pooling and query optimization in high-concurrency environments?",
            "Describe how you design a resilient REST API with proper error handling and rate limiting."
        ],
        "resume_tip": "Highlight quantifiable performance optimizations, e.g., 'Optimized database queries reducing API latency by 40%'."
    },
    "Frontend Developer": {
        "salary_range": "₹6 - ₹18 LPA ($75k - $125k)",
        "growth_outlook": "Very High Demand (+23% growth in web engineering)",
        "roadmap": {
            "month1": "Master TypeScript, React Hooks, State Management (Redux/Zustand), and Component Optimization.",
            "month2": "Build a high-performance responsive web dashboard using Next.js/React, Tailwind CSS, and Recharts.",
            "month3": "Optimize Web Vitals (LCP, CLS, FID) and build an interactive portfolio website showcasing live deployed apps."
        },
        "project_idea": "Real-time SaaS Dashboard: Interactive analytics platform with WebSockets, dynamic charts, theme toggling, and accessibility audit.",
        "interview_questions": [
            "What is the Virtual DOM and how does React's reconciliation algorithm work under the hood?",
            "Explain Event Delegation, Closure, and Asynchronous JavaScript (Promises vs Async/Await).",
            "How do you optimize page load performance and minimize bundle size in modern React applications?"
        ],
        "resume_tip": "Include links to hosted web applications and GitHub repositories with clean README files and UI previews."
    },
    "Backend Developer": {
        "salary_range": "₹8 - ₹20 LPA ($80k - $135k)",
        "growth_outlook": "High Demand (+21% growth)",
        "roadmap": {
            "month1": "Deep dive into Spring Boot / Node.js architecture, ORM mapping, relational schemas, and Security/JWT.",
            "month2": "Design and implement a microservices-based API gateway with Redis rate-limiting and message queues (Kafka/RabbitMQ).",
            "month3": "Containerize backend services with Docker, set up CI/CD pipeline on GitHub Actions, and practice system design questions."
        },
        "project_idea": "Distributed Task Queue Service: Async job processing engine with Spring Boot / Node.js, Redis Queue, and Postgres.",
        "interview_questions": [
            "What is ACID compliance in database transactions and how do isolated transaction levels work?",
            "How do you secure a REST API against SQL Injection, XSS, and CSRF attacks?",
            "Compare Monolithic vs Microservices architecture. When would you choose one over the other?"
        ],
        "resume_tip": "Focus on backend metrics like request throughput (QPS), uptime, API response latency, and database optimizations."
    },
    "Data Scientist": {
        "salary_range": "₹10 - ₹25 LPA ($95k - $150k)",
        "growth_outlook": "Explosive Growth (+35% annual AI/ML demand)",
        "roadmap": {
            "month1": "Master Pandas, NumPy, Scikit-learn, Exploratory Data Analysis (EDA), and Statistical Testing.",
            "month2": "Develop supervised & unsupervised Machine Learning models; evaluate metrics (Precision, Recall, F1, ROC-AUC).",
            "month3": "Deploy ML model endpoints via FastAPI/Flask with Streamlit frontend dashboards; publish Jupyter notebooks on Kaggle/GitHub."
        },
        "project_idea": "Predictive Customer Churn Analytics: ML pipeline with feature engineering, XGBoost classification, and interactive Flask web UI.",
        "interview_questions": [
            "Explain Overfitting vs Underfitting and techniques to prevent it (Regularization, Cross-Validation).",
            "How does a Random Forest model differ from Gradient Boosting (XGBoost)?",
            "What metrics do you use for imbalanced classification datasets?"
        ],
        "resume_tip": "Demonstrate business value of models, e.g., 'Built churn prediction model with 92% accuracy, reducing customer loss by 15%'."
    },
    "Machine Learning Engineer": {
        "salary_range": "₹12 - ₹28 LPA ($100k - $165k)",
        "growth_outlook": "Top Tier Growth (+40% demand in AI engineering)",
        "roadmap": {
            "month1": "Deep learning fundamentals with PyTorch / TensorFlow; CNNs, Transformers, and NLP model fine-tuning.",
            "month2": "Master MLOps tools (MLflow, Docker, Kubernetes) for automated model retraining, versioning, and monitoring.",
            "month3": "Build end-to-end AI pipeline deploying Hugging Face Large Language Models (LLMs) with LangChain and vector databases."
        },
        "project_idea": "AI Resume & Document Question Answering System: RAG pipeline using LangChain, OpenAI/HuggingFace embeddings, and ChromaDB.",
        "interview_questions": [
            "Explain the Transformer architecture and how Self-Attention mechanism operates.",
            "How do you handle model latency and memory constraints during real-time inference serving?",
            "What is Retrieval-Augmented Generation (RAG) and how does it prevent LLM hallucination?"
        ],
        "resume_tip": "Quantify model inference speedup, model accuracy improvements, and MLOps deployment automation."
    },
    "DevOps Engineer": {
        "salary_range": "₹9 - ₹24 LPA ($90k - $145k)",
        "growth_outlook": "Critical Industry Demand (+24% annual growth)",
        "roadmap": {
            "month1": "Advanced Linux system administration, Shell/Python scripting, and Docker containerization.",
            "month2": "Master Infrastructure as Code (Terraform), Kubernetes cluster orchestration, and CI/CD pipelines (GitHub Actions/Jenkins).",
            "month3": "Set up production observability (Prometheus + Grafana), cloud security, and automated deployment strategies."
        },
        "project_idea": "Automated Cloud Infrastructure & CI/CD Pipeline: Multi-stage Jenkins/GitHub Actions pipeline deploying Kubernetes cluster via Terraform on AWS.",
        "interview_questions": [
            "Explain Kubernetes architecture: Kube-apiserver, etcd, Kubelet, and Kube-proxy.",
            "What is the difference between Docker image layers and containers?",
            "How do you implement zero-downtime deployments and rollback strategies?"
        ],
        "resume_tip": "Highlight automation milestones, e.g., 'Reduced deployment turnaround time from 2 hours to 5 minutes via automated CI/CD'."
    },
    "Cloud Engineer": {
        "salary_range": "₹8 - ₹22 LPA ($85k - $140k)",
        "growth_outlook": "High Demand (+22% annual cloud adoption)",
        "roadmap": {
            "month1": "Core AWS/Azure architecture services (EC2/VM, S3/Blob, VPC/VNet, IAM, Serverless Functions).",
            "month2": "Implement Terraform provisioning, CloudWatch monitoring, and automated cloud security policies.",
            "month3": "Prepare for AWS Certified Solutions Architect Associate or Azure Administrator exam."
        },
        "project_idea": "Multi-Region Cloud Architecture: Serverless microservices architecture with API Gateway, AWS Lambda, DynamoDB, and CloudFront CDN.",
        "interview_questions": [
            "What is the AWS Well-Architected Framework and its 6 pillars?",
            "Explain VPC Peering, NAT Gateways, and Security Groups vs Network ACLs.",
            "How do you optimize cloud architecture costs without sacrificing availability?"
        ],
        "resume_tip": "Include cloud certification badges and list specific cloud infrastructure management achievements."
    }
}


def _extract_years_of_experience(sections: dict) -> float:
    text = ""
    if sections:
        text = " ".join(sections.get("experience", []) + sections.get("projects", []) + sections.get("summary", []))
    if not text:
        return 0.0

    patterns = [
        r"(\d+(?:\.\d+)?)\s*\+?\s*years?\s*(?:of\s*)?(?:experience|exp)",
        r"experience\s*(?:of\s*)?(\d+(?:\.\d+)?)\s*\+?\s*years?",
        r"(\d+(?:\.\d+)?)\s*\+?\s*yrs?\s*(?:of\s*)?(?:experience|exp)",
    ]
    found = []
    for pat in patterns:
        for m in re.finditer(pat, text.lower()):
            try:
                found.append(float(m.group(1)))
            except ValueError:
                pass
    return max(found) if found else 0.0


def _determine_education_level(sections: dict) -> str:
    text = ""
    if sections:
        text = " ".join(sections.get("education", []) + sections.get("summary", []))
    lower = text.lower()
    if re.search(r"\bph\.?d\b|\bdoctor\b", lower):
        return "PhD"
    if re.search(r"\bm\.?tech\b|\bm\.?e\.?\b|\bmaster\b", lower):
        return "Master's"
    if re.search(r"\bb\.?tech\b|\bb\.?e\b|\bbachelor\b|\bundergrad\b|\bbsc\b", lower):
        return "Bachelor's"
    if re.search(r"\bdiploma\b", lower):
        return "Diploma"
    return "Not specified"


def _project_skill_matches(sections: dict, role_skills: list) -> list:
    if not sections:
        return []
    project_text = " ".join(sections.get("projects", [])).lower()
    matches = []
    for skill in role_skills:
        if re.search(r"\b" + re.escape(skill.lower()) + r"\b", project_text):
            matches.append(skill)
    return matches


def _build_career_reasons(role: str, matched_count: int, total_required: int, experience_years: float,
                          education_level: str, project_matches: list, missing_skills: list) -> list:
    reasons = []
    reasons.append(f"Your resume matches {matched_count}/{total_required} core skills for the {role} role.")
    if project_matches:
        reasons.append(f"Project experience is aligned with {', '.join(project_matches[:3])}.")
    else:
        reasons.append("Your resume has limited role-specific project examples; add a targeted project showcasing the role's key technologies.")

    if experience_years > 0:
        reasons.append(f"Detected approximately {experience_years:.1f} years of experience from your resume text.")
    else:
        reasons.append("Years of experience could not be inferred reliably; include explicit durations for your roles.")

    if education_level != "Not specified":
        reasons.append(f"Education level appears to be {education_level}, which supports this role's profile.")
    else:
        reasons.append("Education details were not clearly detected; listing your degree or certifications helps recruiters.")

    if missing_skills:
        reasons.append(f"Learning {', '.join(missing_skills[:3])} will improve your fit for this role.")
    return reasons


def _build_next_skills(missing_skills: list, required_skills: list) -> list:
    next_skills = []
    for skill in missing_skills:
        if skill not in next_skills:
            next_skills.append(skill)
        if len(next_skills) >= 5:
            break
    for skill in required_skills:
        if skill not in next_skills and len(next_skills) < 5:
            next_skills.append(skill)
    return next_skills


def recommend_careers(skills: list, sections: dict) -> list:
    if not skills:
        return []

    experience_years = _extract_years_of_experience(sections)
    education_level = _determine_education_level(sections)
    user_profile = " ".join(skills)
    role_profiles = {role: " ".join(req) for role, req in ROLE_SKILLS.items()}

    corpus = [user_profile] + list(role_profiles.values())
    vectorizer = TfidfVectorizer()
    tfidf_matrix = vectorizer.fit_transform(corpus)

    similarities = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:]).flatten()
    role_names = list(role_profiles.keys())

    ranked = sorted(
        zip(role_names, similarities),
        key=lambda x: x[1],
        reverse=True,
    )

    results = []
    lower_skills = [sk.lower() for sk in skills]
    for role, score in ranked[:5]:
        required_skills = ROLE_SKILLS[role]
        matched_skills = [
            s for s in required_skills
            if s.lower() in lower_skills
        ]
        missing_skills = [
            s for s in required_skills
            if s.lower() not in lower_skills
        ]
        project_matches = _project_skill_matches(sections, required_skills)
        reasons = _build_career_reasons(
            role,
            len(matched_skills),
            len(required_skills),
            experience_years,
            education_level,
            project_matches,
            missing_skills,
        )
        next_skills = _build_next_skills(missing_skills, required_skills)
        guidance = CAREER_GUIDANCE_DB.get(role, {
            "salary_range": "₹6 - ₹16 LPA ($70k - $120k)",
            "growth_outlook": "Steady Industry Growth (+18% hiring demand)",
            "roadmap": {
                "month1": f"Strengthen fundamentals in missing core skills: {', '.join(missing_skills[:3]) or 'Advanced Domain Skills'}.",
                "month2": "Build a hands-on production project implementing industry best practices.",
                "month3": "Prepare for technical interviews and update resume & LinkedIn with completed projects."
            },
            "project_idea": f"Full-stack industry project demonstrating expertise in {role}.",
            "interview_questions": [
                f"How do you design scalable architecture for a {role} role?",
                "Describe a challenging technical problem you solved in your past projects.",
                "What tools and methodologies do you use for code quality and testing?"
            ],
            "resume_tip": "Focus on quantifiable achievements, technical metrics, and clear impact statements."
        })

        results.append({
            "role": role,
            "recommended_role": role,
            "match_score": round(float(score) * 100, 1),
            "match_percentage": round(float(score) * 100, 1),
            "required_skills": required_skills,
            "matched_skills": matched_skills,
            "missing_skills": missing_skills,
            "next_skills": next_skills,
            "reasons": reasons,
            "salary_range": guidance["salary_range"],
            "growth_outlook": guidance["growth_outlook"],
            "roadmap": guidance["roadmap"],
            "project_idea": guidance["project_idea"],
            "interview_questions": guidance["interview_questions"],
            "resume_tip": guidance["resume_tip"],
        })

    return results

def recommend_courses(missing_skills: list) -> list:
    recommendations = []
    for skill in missing_skills[:10]:
        for key, courses in COURSES.items():
            if key.lower() in skill.lower() or skill.lower() in key.lower():
                for course in courses:
                    if course not in recommendations:
                        recommendations.append({**course, "skill": skill})
    return recommendations[:10]


GITHUB_API_BASE = "https://api.github.com"
GITHUB_USER_AGENT = "ResumeAnalyserAI/1.0"

GITHUB_SKILL_SYNONYMS = {
    "git": {"git", "github", "gitlab", "version control"},
    "github": {"github", "git", "gitlab"},
    "rest api": {"rest api", "restful api", "restful services", "rest", "api"},
    "spring boot": {"spring boot", "spring", "spring framework", "springframework"},
    "node.js": {"node.js", "nodejs", "node"},
    "typescript": {"typescript", "ts"},
    "javascript": {"javascript", "js", "ecmascript"},
    "c#": {"c#", "csharp"},
    "c++": {"c++", "cpp", "cplusplus"},
    "kubernetes": {"kubernetes", "k8s"},
    "docker": {"docker", "container"},
    "sql": {"sql", "postgresql", "mysql", "sqlite", "nosql"},
    "react": {"react", "reactjs", "react.js"},
    "vue": {"vue", "vuejs", "vue.js"},
    "angular": {"angular", "angularjs", "angular.js"},
    "aws": {"aws", "amazon web services"},
    "gcp": {"gcp", "google cloud", "google cloud platform"},
    "azure": {"azure", "microsoft azure"},
}


def _normalize_text(text: str) -> str:
    if not text:
        return ""
    normalized = text.lower()
    normalized = re.sub(r"[\W_]+", " ", normalized)
    normalized = re.sub(r"\s+", " ", normalized).strip()
    return normalized


def _normalize_skill(skill: str) -> str:
    if not skill:
        return ""
    norm = _normalize_text(skill)
    norm = norm.replace("c sharp", "csharp").replace("c plus plus", "cplusplus")
    norm = norm.replace("#", "sharp").replace("+", "plus")
    return norm.strip()


def _expand_skill_aliases(skill: str) -> set:
    norm = _normalize_skill(skill)
    if norm in GITHUB_SKILL_SYNONYMS:
        return {_normalize_skill(alias) for alias in GITHUB_SKILL_SYNONYMS[norm]}
    return {norm}


def _valid_github_username(username: str) -> bool:
    return bool(re.fullmatch(r"[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})", username))


def _parse_github_profile(profile: str) -> str | None:
    if not profile:
        return None
    profile = profile.strip()
    if profile.lower().startswith("http://") or profile.lower().startswith("https://"):
        try:
            parsed = urllib.parse.urlparse(profile)
            if parsed.netloc.lower().endswith("github.com"):
                path_parts = [p for p in parsed.path.split("/") if p]
                if path_parts:
                    candidate = path_parts[0]
                    if _valid_github_username(candidate):
                        return candidate
        except Exception:
            return None
        return None
    candidate = profile.split("/")[-1].strip()
    return candidate if _valid_github_username(candidate) else None


def _fetch_github_repos(username: str) -> list:
    url = f"{GITHUB_API_BASE}/users/{urllib.parse.quote(username)}/repos?type=owner&per_page=100&sort=updated"
    headers = {
        "User-Agent": GITHUB_USER_AGENT,
        "Accept": "application/vnd.github.v3+json",
    }
    request_obj = urllib.request.Request(url, headers=headers)
    try:
        context = ssl.create_default_context()
        with urllib.request.urlopen(request_obj, timeout=10, context=context) as resp:
            data = resp.read().decode("utf-8")
            repos = json.loads(data)
            return repos if isinstance(repos, list) else []
    except HTTPError as he:
        if he.code == 404:
            return []
        return []
    except URLError:
        return []
    except Exception:
        return []


def _candidate_github_skills() -> set:
    skills = set()
    for skill_list in SKILL_DB.values():
        skills.update(skill_list)
    for skill_list in ROLE_SKILLS.values():
        skills.update(skill_list)
    skills.update(["GitHub", "GitLab", "Azure", "AWS", "GCP", "Docker", "Kubernetes"])
    return skills


def _build_github_evidence(repos: list) -> tuple[set, list]:
    evidence_skills = set()
    repos_with_evidence = []
    for repo in repos:
        repo_name = str(repo.get("name", "") or "")
        repo_desc = str(repo.get("description", "") or "")
        repo_lang = str(repo.get("language", "") or "")
        repo_url = str(repo.get("html_url", "") or "")
        evidence_text = " ".join([repo_name, repo_desc, repo_lang])
        normalized_text = _normalize_text(evidence_text)

        matched = set()
        for skill in _candidate_github_skills():
            aliases = _expand_skill_aliases(skill)
            if any(re.search(r"\b" + re.escape(alias) + r"\b", normalized_text) for alias in aliases):
                matched.add(skill)
        if repo_lang and repo_lang.lower() not in {"other", ""}:
            for candidate in _candidate_github_skills():
                if _normalize_skill(candidate) == _normalize_skill(repo_lang):
                    matched.add(candidate)
        if matched:
            evidence_skills.update(matched)
            repos_with_evidence.append({
                "name": repo_name,
                "url": repo_url,
                "description": repo_desc,
                "language": repo_lang,
                "matched_skills": sorted(matched),
            })
    return evidence_skills, repos_with_evidence


def verify_github_profile(resume_skills: list, github_profile: str) -> dict | None:
    if not github_profile or not github_profile.strip():
        return None
    username = _parse_github_profile(github_profile)
    if not username:
        return {
            "profile": github_profile,
            "valid": False,
            "reason": "Invalid GitHub username or profile URL.",
            "verified_skills": [],
            "partially_verified_skills": [],
            "resume_only_skills": resume_skills or [],
            "github_only_skills": [],
            "repository_count": 0,
            "repositories": [],
        }

    repos = _fetch_github_repos(username)
    if not repos:
        return {
            "profile": username,
            "valid": False,
            "reason": "GitHub profile not found or public repositories are unavailable.",
            "verified_skills": [],
            "partially_verified_skills": [],
            "resume_only_skills": resume_skills or [],
            "github_only_skills": [],
            "repository_count": 0,
            "repositories": [],
        }

    resume_skills_norm = {_normalize_skill(s) for s in (resume_skills or [])}
    evidence_skills, repos_with_evidence = _build_github_evidence(repos)
    evidence_norm = {_normalize_skill(s) for s in evidence_skills}

    verified = []
    partially_verified = []
    resume_only = []
    github_only = []

    for skill in resume_skills or []:
        norm = _normalize_skill(skill)
        aliases = _expand_skill_aliases(skill)
        if norm in evidence_norm or aliases & evidence_norm:
            verified.append(skill)
        elif any(alias in _normalize_text(repo.get("name", "") + " " + repo.get("description", "")) for alias in aliases for repo in repos_with_evidence):
            partially_verified.append(skill)
        else:
            resume_only.append(skill)

    for evidence in sorted(evidence_skills):
        norm = _normalize_skill(evidence)
        if norm not in resume_skills_norm and all(norm not in _expand_skill_aliases(rs) for rs in resume_skills or []):
            github_only.append(evidence)

    return {
        "profile": username,
        "valid": True,
        "reason": f"Found {len(repos)} public repository(ies) for {username}.",
        "verified_skills": sorted(verified),
        "partially_verified_skills": sorted(partially_verified),
        "resume_only_skills": sorted(resume_only),
        "github_only_skills": sorted(github_only),
        "repository_count": len(repos),
        "repositories": repos_with_evidence,
    }
