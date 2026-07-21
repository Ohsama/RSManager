from pydantic import BaseModel, ConfigDict
from typing import Optional, List, Dict, Any
from datetime import datetime


class DeviceBrandCreate(BaseModel):
    name: str


class DeviceModelCreate(BaseModel):
    name: str
    release_year: Optional[int] = None
    specs: Optional[Dict[str, Any]] = None
    image_url: Optional[str] = None


class DeviceModelBase(BaseModel):
    name: str
    image_url: Optional[str] = None
    specs: Optional[Dict[str, Any]] = None
    release_year: Optional[int] = None


class DeviceModelResponse(DeviceModelBase):
    id: int
    brand_id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class DeviceBrandBase(BaseModel):
    name: str


class DeviceBrandResponse(DeviceBrandBase):
    id: int
    created_at: datetime
    models: List[DeviceModelResponse] = []

    model_config = ConfigDict(from_attributes=True)


class DeviceSearchResponse(DeviceModelResponse):
    brand_name: str
