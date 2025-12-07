# gazelle:ignore all

from datetime import date
from typing import Self

from foodapp.core.base_model import BaseModel
from foodapp.features.shopping.exceptions import InvalidDateRangeError
from pydantic import model_validator


class DateRange(BaseModel):
    start_date: date
    end_date: date

    @model_validator(mode="after")
    def check_dates(self) -> Self:
        if self.start_date > self.end_date:
            raise InvalidDateRangeError(self.start_date, self.end_date)
        return self

    def to_key(self) -> str:
        return f"{self.start_date.isoformat()}_{self.end_date.isoformat()}"
