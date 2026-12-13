"""
Pydantic v2 schemas for the portfolio.json single source of truth
stored on AWS S3 and served via CloudFront.
"""

from __future__ import annotations

from typing import List, Literal, Optional
from pydantic import BaseModel, Field


class SocialLinks(BaseModel):
    github: Optional[str] = None
    linkedin: Optional[str] = None
    leetcode: Optional[str] = None


class Profile(BaseModel):
    name: str
    firstName: Optional[str] = None
    lastName: Optional[str] = None
    role: Optional[str] = None
    location: Optional[str] = None
    brand: Optional[str] = None
    organization: Optional[str] = None
    eyebrow: Optional[str] = None
    subtitle: Optional[str] = None
    summary: Optional[str] = None
    pills: List[str] = Field(default_factory=list)
    avatarUrl: Optional[str] = None
    logoUrl: Optional[str] = None
    resumeUrl: Optional[str] = None
    email: Optional[str] = None
    website: Optional[str] = None
    socials: SocialLinks = Field(default_factory=SocialLinks)


class MetricItem(BaseModel):
    value: str
    label: str


class TechItem(BaseModel):
    src: str = ""
    title: str


class GitHubMeta(BaseModel):
    repoUrl: str
    liveUrl: Optional[str] = None
    stars: int = 0
    forks: int = 0
    primaryLanguage: Optional[str] = None
    lastPushedAt: Optional[str] = None


class FeaturedProject(BaseModel):
    id: int | str
    heading: str
    category: Optional[str] = "PROJECT"
    date: Optional[str] = ""
    featured: bool = False
    problem: Optional[str] = None
    description: str = ""
    highlights: List[str] = Field(default_factory=list)
    imgSrc: Optional[str] = None
    tech: List[TechItem] = Field(default_factory=list)
    linkTo: Optional[str] = None
    displayUrl: Optional[str] = None
    source: Literal["resume", "github", "both"] = "resume"
    githubRepo: Optional[str] = None
    github: Optional[GitHubMeta | str] = None


class OtherRepo(BaseModel):
    nameWithOwner: str
    name: str
    description: Optional[str] = None
    url: str
    homepageUrl: Optional[str] = None
    isPrivate: bool = False
    stargazerCount: int = 0
    forkCount: int = 0
    primaryLanguage: Optional[str] = None
    pushedAt: Optional[str] = None
    topics: List[str] = Field(default_factory=list)


class SkillItem(BaseModel):
    name: str
    pillar: Optional[str] = "Frontend Core"
    imgSrc: Optional[str] = None
    source: Literal["resume", "github", "both"] = "resume"


class SkillPillar(BaseModel):
    id: str
    title: str
    icon: Optional[str] = "code_blocks"
    description: Optional[str] = None
    skills: List[str] = Field(default_factory=list)


class CertificationItem(BaseModel):
    id: int | str
    name: str
    issuer: Optional[str] = "Verified"
    icon: Optional[str] = "verified"
    badges: List[str] = Field(default_factory=list)
    tasks: List[str] = Field(default_factory=list)
    imgSrc: Optional[str] = None
    source: Optional[str] = None


class ActivityItem(BaseModel):
    id: int | str
    name: str
    category: Literal["sprint", "art"] | str = "sprint"
    level: Optional[str] = "Achievement"
    icon: Optional[str] = "trophy"
    imgSrc: Optional[str] = None


class ExperienceItem(BaseModel):
    company: str
    role: str
    period: str
    location: Optional[str] = None
    highlights: List[str] = Field(default_factory=list)


class EducationItem(BaseModel):
    institution: str
    degree: str
    period: str
    score: Optional[str] = None


class LeetCodeStats(BaseModel):
    username: Optional[str] = None
    totalSolved: int = 0
    easy: int = 0
    medium: int = 0
    hard: int = 0
    contestRating: Optional[float] = None
    badges: List[str] = Field(default_factory=list)


class PortfolioData(BaseModel):
    profile: Profile
    metrics: List[MetricItem] = Field(default_factory=list)
    featuredProjects: List[FeaturedProject] = Field(default_factory=list)
    otherRepos: List[OtherRepo] = Field(default_factory=list)
    skills: List[SkillItem] = Field(default_factory=list)
    skillPillars: List[SkillPillar] = Field(default_factory=list)
    certifications: List[CertificationItem] = Field(default_factory=list)
    activities: List[ActivityItem] = Field(default_factory=list)
    experience: List[ExperienceItem] = Field(default_factory=list)
    education: List[EducationItem] = Field(default_factory=list)
    leetcode: Optional[LeetCodeStats] = None
    lastUpdated: str
