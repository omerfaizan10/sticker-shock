-- The headline question (CPT 73721) needs rates from at least three hospitals.

select service_id, hospitals_with_rates
from STICKER_SHOCK.marts.mart_service_spread
where service_id = 33 and coalesce(hospitals_with_rates, 0) < 3