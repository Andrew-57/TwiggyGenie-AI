from typing import List, Literal, Optional
from pydantic import BaseModel, Field, field_validator

DietType = Literal["veg", "jain", "eggetarian", "nonveg"]
RoleType = Literal["customer", "admin"]


class SignupRequest(BaseModel):
    email: str = Field(min_length=5, max_length=255)
    password: str = Field(min_length=6, max_length=128)
    name: str = Field(min_length=1, max_length=120)
    city: str = Field(default="Bengaluru", min_length=2, max_length=64)
    address: str = Field(default="Central Bengaluru", min_length=3, max_length=255)
    diet: DietType = "veg"
    allergens: List[str] = Field(default_factory=list)
    default_budget: int = Field(default=500, gt=0, le=100000)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        s = v.strip().lower()
        if "@" not in s or "." not in s.split("@")[-1]:
            raise ValueError("Invalid email address")
        return s

    @field_validator("name")
    @classmethod
    def validate_name(cls, v: str) -> str:
        s = v.strip()
        if not s:
            raise ValueError("Name cannot be blank")
        return s


class LoginRequest(BaseModel):
    email: str = Field(min_length=3, max_length=255)
    password: str = Field(min_length=1, max_length=128)


class EvalTokenRequest(BaseModel):
    diet: DietType = "veg"
    allergens: List[str] = Field(default_factory=list)
    city: str = Field(default="Bengaluru", min_length=2, max_length=64)
    budget: int = Field(default=500, gt=0, le=100000)
    role: RoleType = "customer"


class UpdateProfileRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    city: Optional[str] = Field(default=None, min_length=2, max_length=64)
    address: Optional[str] = Field(default=None, min_length=3, max_length=255)
    diet: Optional[DietType] = None
    allergens: Optional[List[str]] = None
    default_budget: Optional[int] = Field(default=None, gt=0, le=100000)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=6, max_length=128)


class AddToCartRequest(BaseModel):
    dish_id: str = Field(min_length=1, max_length=32)
    quantity: int = Field(default=1, gt=0, le=50)


class UpdateCartItemRequest(BaseModel):
    quantity: int = Field(ge=0, le=50)


class PlaceOrderRequest(BaseModel):
    confirmation_id: str = Field(min_length=1, max_length=128)


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=4000)


class ChatRequest(BaseModel):
    messages: List[ChatMessage] = Field(min_length=1, max_length=40)


class ToggleRestaurantRequest(BaseModel):
    is_open: bool


class UpdateDishRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    price: Optional[int] = Field(default=None, gt=0, le=50000)
    spice_level: Optional[int] = Field(default=None, ge=0, le=5)
    jain_friendly: Optional[bool] = None
    prep_minutes: Optional[int] = Field(default=None, ge=1, le=180)
