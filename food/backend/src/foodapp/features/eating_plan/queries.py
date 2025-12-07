from datetime import date

from foodapp.core.base_model import BaseModel


class GetEatingPlanViewQuery(BaseModel):
    from_date: date
    to_date: date


__all__ = ["GetEatingPlanViewQuery"]
