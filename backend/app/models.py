from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship
from app.db import Base


def utcnow():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    name = Column(String(255), nullable=False)
    role = Column(String(32), nullable=False, default="customer")  # customer, admin
    city = Column(String(100), nullable=False, default="Bengaluru")
    address = Column(String(255), nullable=False, default="Central Bengaluru")
    lat = Column(Float, nullable=False, default=12.9716)
    lng = Column(Float, nullable=False, default=77.5946)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    preferences = relationship("UserPreference", back_populates="user", uselist=False, cascade="all, delete-orphan")


class UserPreference(Base):
    __tablename__ = "user_preferences"

    id = Column(String(36), primary_key=True)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    diet = Column(String(32), nullable=False, default="veg")
    allergens = Column(JSON, nullable=False, default=list)
    default_budget = Column(Integer, nullable=False, default=500)

    user = relationship("User", back_populates="preferences")


class Restaurant(Base):
    __tablename__ = "restaurants"

    id = Column(String(16), primary_key=True)
    name = Column(String(255), nullable=False)
    city = Column(String(100), nullable=False, index=True)
    cuisine = Column(String(100), nullable=False, index=True)
    description = Column(Text, nullable=False)
    lat = Column(Float, nullable=False)
    lng = Column(Float, nullable=False)
    rating = Column(Float, nullable=False)
    open_hours = Column(String(64), nullable=False)
    is_open = Column(Boolean, nullable=False, default=True)
    price_band = Column(Integer, nullable=False)

    dishes = relationship("Dish", back_populates="restaurant", cascade="all, delete-orphan")


class Dish(Base):
    __tablename__ = "dishes"

    id = Column(String(16), primary_key=True)
    restaurant_id = Column(String(16), ForeignKey("restaurants.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    veg_type = Column(String(32), nullable=False)
    jain_friendly = Column(Boolean, nullable=False, default=False)
    spice_level = Column(Integer, nullable=False, default=1)
    allergens = Column(JSON, nullable=False, default=list)
    price = Column(Integer, nullable=False)
    prep_minutes = Column(Integer, nullable=False)
    rating = Column(Float, nullable=False)

    restaurant = relationship("Restaurant", back_populates="dishes")


class Cart(Base):
    __tablename__ = "carts"

    id = Column(String(36), primary_key=True)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    restaurant_id = Column(String(16), ForeignKey("restaurants.id"), nullable=True)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    items = relationship("CartItem", back_populates="cart", cascade="all, delete-orphan")


class CartItem(Base):
    __tablename__ = "cart_items"
    __table_args__ = (UniqueConstraint("cart_id", "dish_id", name="uq_cart_dish"),)

    id = Column(String(36), primary_key=True)
    cart_id = Column(String(36), ForeignKey("carts.id", ondelete="CASCADE"), nullable=False)
    dish_id = Column(String(16), ForeignKey("dishes.id"), nullable=False)
    quantity = Column(Integer, nullable=False, default=1)

    cart = relationship("Cart", back_populates="items")
    dish = relationship("Dish")


class OrderConfirmation(Base):
    __tablename__ = "confirmations"

    id = Column(String(64), primary_key=True)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    restaurant_id = Column(String(16), ForeignKey("restaurants.id"), nullable=False)
    cart_fingerprint = Column(String(128), nullable=False)
    total_amount = Column(Integer, nullable=False)
    eta_minutes = Column(Integer, nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    used = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class Order(Base):
    __tablename__ = "orders"

    id = Column(String(36), primary_key=True)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    restaurant_id = Column(String(16), ForeignKey("restaurants.id"), nullable=False)
    total_amount = Column(Integer, nullable=False)
    eta_minutes = Column(Integer, nullable=False)
    status = Column(String(32), nullable=False, default="PLACED")
    confirmation_id = Column(String(64), nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")
    events = relationship("OrderEvent", back_populates="order", cascade="all, delete-orphan")
    restaurant = relationship("Restaurant")
    user = relationship("User")


class OrderItem(Base):
    __tablename__ = "order_items"

    id = Column(String(36), primary_key=True)
    order_id = Column(String(36), ForeignKey("orders.id", ondelete="CASCADE"), nullable=False)
    dish_id = Column(String(16), ForeignKey("dishes.id"), nullable=False)
    dish_name = Column(String(255), nullable=False)
    unit_price = Column(Integer, nullable=False)
    quantity = Column(Integer, nullable=False)

    order = relationship("Order", back_populates="items")


class OrderEvent(Base):
    __tablename__ = "order_events"

    id = Column(String(36), primary_key=True)
    order_id = Column(String(36), ForeignKey("orders.id", ondelete="CASCADE"), nullable=False)
    status = Column(String(32), nullable=False)
    note = Column(String(255), nullable=False, default="")
    created_at = Column(DateTime(timezone=True), default=utcnow)

    order = relationship("Order", back_populates="events")


class SafetyEvent(Base):
    __tablename__ = "safety_events"

    id = Column(String(36), primary_key=True)
    user_id = Column(String(36), nullable=True)
    event_type = Column(String(64), nullable=False)  # diet_block, allergen_block, closed_restaurant, etc.
    detail = Column(String(500), nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class AgentTrace(Base):
    __tablename__ = "agent_traces"

    id = Column(String(36), primary_key=True)
    user_id = Column(String(36), nullable=False)
    tool_name = Column(String(64), nullable=False)
    status = Column(String(16), nullable=False)  # ok, error
    latency_ms = Column(Integer, nullable=False, default=0)
    summary = Column(String(500), nullable=False, default="")
    created_at = Column(DateTime(timezone=True), default=utcnow)
