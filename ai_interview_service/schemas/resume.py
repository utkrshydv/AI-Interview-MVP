from typing import Annotated, Literal

from pydantic import BaseModel, Field, StringConstraints

ShortStr = Annotated[str, StringConstraints(strip_whitespace=True, max_length=200)]
MediumStr = Annotated[str, StringConstraints(strip_whitespace=True, max_length=3000)]
LongStr = Annotated[str, StringConstraints(strip_whitespace=True, max_length=5000)]
BulletStr = Annotated[str, StringConstraints(strip_whitespace=True, max_length=1000)]
SkillStr = Annotated[str, StringConstraints(strip_whitespace=True, max_length=100)]
LinkUrlStr = Annotated[str, StringConstraints(strip_whitespace=True, max_length=500)]
EmailStr = Annotated[str, StringConstraints(strip_whitespace=True, max_length=320)]
PhoneStr = Annotated[str, StringConstraints(strip_whitespace=True, max_length=50)]


class ProfileLink(BaseModel):
    type: Literal["linkedin", "github", "portfolio", "other"] = "other"
    url: LinkUrlStr = ""


class ExperienceEntry(BaseModel):
    title: ShortStr = ""
    company: ShortStr = ""
    start_date: ShortStr = ""
    end_date: ShortStr = ""
    bullets: list[BulletStr] = Field(default_factory=list, max_length=20)


class EducationEntry(BaseModel):
    degree: ShortStr = ""
    institution: ShortStr = ""
    dates: ShortStr = ""
    details: MediumStr = ""


class ProjectEntry(BaseModel):
    name: ShortStr = ""
    description: MediumStr = ""
    tech: list[SkillStr] = Field(default_factory=list, max_length=30)
    bullets: list[BulletStr] = Field(default_factory=list, max_length=20)


class ResumeProfile(BaseModel):
    name: ShortStr = ""
    email: EmailStr = ""
    phone: PhoneStr = ""
    links: list[ProfileLink] = Field(default_factory=list, max_length=20)
    summary: MediumStr = ""
    skills: list[SkillStr] = Field(default_factory=list, max_length=100)
    experience: list[ExperienceEntry] = Field(default_factory=list, max_length=30)
    education: list[EducationEntry] = Field(default_factory=list, max_length=20)
    projects: list[ProjectEntry] = Field(default_factory=list, max_length=30)
    certifications: list[SkillStr] = Field(default_factory=list, max_length=50)


def profile_serialized_size(profile: ResumeProfile) -> int:
    """Return the serialized character length of a profile."""
    return len(profile.model_dump_json())
