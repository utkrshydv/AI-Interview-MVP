from typing import Annotated, Literal

from pydantic import (
    BaseModel,
    Field,
    StringConstraints,
    field_validator,
    model_validator,
)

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


_EDUCATION_LEVEL_MAP = {
    "school": "school",
    "high_school": "school",
    "higher_secondary": "school",
    "10th": "school",
    "12th": "school",
    "graduation": "graduation",
    "graduate": "graduation",
    "bachelor": "graduation",
    "bachelors": "graduation",
    "undergraduate": "graduation",
    "b_tech": "graduation",
    "btech": "graduation",
    "b_sc": "graduation",
    "bsc": "graduation",
    "post_graduation": "post_graduation",
    "postgraduate": "post_graduation",
    "postgraduate_degree": "post_graduation",
    "master": "post_graduation",
    "masters": "post_graduation",
    "m_tech": "post_graduation",
    "mtech": "post_graduation",
    "mba": "post_graduation",
    "phd": "post_graduation",
    "diploma": "diploma",
    "other": "other",
}

_SCHOOL_CLASS_MAP = {
    "10": "10th",
    "10th": "10th",
    "class_10": "10th",
    "class_10th": "10th",
    "12": "12th",
    "12th": "12th",
    "class_12": "12th",
    "class_12th": "12th",
}


class EducationEntry(BaseModel):
    education_level: Literal[
        "school", "graduation", "post_graduation", "diploma", "other"
    ] = "graduation"
    degree: ShortStr = ""
    institution: ShortStr = ""
    start_year: ShortStr = ""
    end_year: ShortStr = ""
    cgpa: ShortStr = ""
    school_class: Literal["", "10th", "12th"] = ""
    passing_year: ShortStr = ""
    marks: ShortStr = ""
    board: ShortStr = ""
    dates: ShortStr = ""
    details: MediumStr = ""

    @field_validator("details", mode="before")
    @classmethod
    def _coerce_details(cls, value):
        if isinstance(value, list):
            return "; ".join(
                str(item).strip() for item in value if str(item).strip()
            )
        if value is None:
            return ""
        return value

    @field_validator("education_level", mode="before")
    @classmethod
    def _normalize_education_level(cls, value):
        text = str(value or "").strip().lower()
        key = text.replace(" ", "_").replace("-", "_")
        if key in _EDUCATION_LEVEL_MAP:
            return _EDUCATION_LEVEL_MAP[key]
        if "post" in text or "master" in text:
            return "post_graduation"
        if "school" in text:
            return "school"
        if "diploma" in text:
            return "diploma"
        if "bachelor" in text or "graduat" in text:
            return "graduation"
        return "graduation"

    @field_validator("school_class", mode="before")
    @classmethod
    def _normalize_school_class(cls, value):
        text = str(value or "").strip().lower()
        key = text.replace(" ", "_").replace("-", "_")
        if key in _SCHOOL_CLASS_MAP:
            return _SCHOOL_CLASS_MAP[key]
        if "10" in text:
            return "10th"
        if "12" in text:
            return "12th"
        return ""


class ProjectEntry(BaseModel):
    name: ShortStr = ""
    description: MediumStr = ""
    tech: list[SkillStr] = Field(default_factory=list, max_length=30)
    bullets: list[BulletStr] = Field(default_factory=list, max_length=20)


class CertificationEntry(BaseModel):
    name: ShortStr = ""
    url: LinkUrlStr = ""

    @model_validator(mode="before")
    @classmethod
    def _coerce_string(cls, value):
        if isinstance(value, str):
            return {"name": value, "url": ""}
        if value is None:
            return {"name": "", "url": ""}
        return value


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
    certifications: list[CertificationEntry] = Field(default_factory=list, max_length=50)


def profile_serialized_size(profile: ResumeProfile) -> int:
    """Return the serialized character length of a profile."""
    return len(profile.model_dump_json())
