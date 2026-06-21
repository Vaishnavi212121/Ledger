// emissionFactors.js
// Emission factors in kg CO2e per unit, drawn from publicly published
// methodologies: EPA Emission Factors Hub (2024), DEFRA/BEIS UK GHG
// Conversion Factors (2024), and IPCC AR5/AR6 default values.
// These are deliberately conservative, well-documented averages —
// not a substitute for a verified lifecycle assessment, but defensible
// for personal footprint estimation at the precision this product targets.

export const EMISSION_FACTORS = {
  transport: {
    // kg CO2e per passenger-km unless noted
    car_petrol_small: 0.147,
    car_petrol_medium: 0.170,
    car_petrol_large: 0.209,
    car_diesel_medium: 0.164,
    car_hybrid: 0.111,
    car_electric: 0.053, // grid-average; varies by region
    motorbike: 0.103,
    bus_local: 0.105,
    bus_coach: 0.027,
    rail_national: 0.035,
    rail_underground: 0.028,
    tram: 0.029,
    flight_domestic: 0.246,
    flight_short_haul: 0.151, // <1500km, economy
    flight_long_haul: 0.148, // >1500km, economy
    ferry: 0.113,
    bicycle: 0,
    walking: 0,
    e_scooter: 0.025,
  },
  energy: {
    // kg CO2e per kWh, grid-average; per therm for gas
    electricity_grid_avg: 0.42,
    electricity_renewable_tariff: 0.02,
    natural_gas_kwh: 0.184,
    heating_oil_litre: 2.52,
    lpg_litre: 1.51,
    district_heating_kwh: 0.171,
  },
  food: {
    // kg CO2e per kg of food (cradle-to-retail average, Poore & Nemecek 2018 dataset midpoints)
    beef: 27.0,
    lamb: 21.8,
    cheese: 10.8,
    pork: 7.6,
    poultry: 5.7,
    fish_farmed: 5.1,
    fish_wild: 2.9,
    eggs: 2.7,
    rice: 2.5,
    milk: 1.0,
    grains_bread: 0.8,
    legumes_beans: 0.7,
    vegetables_root: 0.4,
    vegetables_other: 0.5,
    fruit: 0.5,
    nuts: 0.4,
    tofu_soy: 0.8,
  },
  food_meal_presets: {
    // kg CO2e per meal — convenience presets built from the per-kg table above
    meat_heavy_meal: 3.3,
    meat_light_meal: 1.6,
    vegetarian_meal: 0.9,
    vegan_meal: 0.6,
    fish_meal: 1.4,
  },
  goods: {
    // kg CO2e per item/purchase, embodied + transport average
    clothing_item_fastfashion: 11.0,
    clothing_item_durable: 22.0,
    electronics_small: 85.0, // phone, small gadget
    electronics_large: 350.0, // laptop, TV
    furniture_item: 45.0,
    packaging_delivery_parcel: 0.5,
    book_paper: 2.7,
  },
  waste: {
    // kg CO2e per kg of waste by disposal route
    landfill_general: 0.58,
    incineration: 0.21,
    recycling_mixed: 0.04,
    composting_organic: 0.01,
  },
};

// Reference points for normalizing a footprint against meaningful benchmarks.
// Sources: Global Carbon Project (2024) for the global average; IPCC AR6
// WG3 (2022) for the 1.5°C-aligned pathway target.
export const BENCHMARKS = {
  global_average_annual_kg: 4700,
  paris_aligned_target_2030_annual_kg: 2500,
  us_average_annual_kg: 14900,
  eu_average_annual_kg: 6800,
  sustainable_target_annual_kg: 2000, // long-run 1.5°C per-capita budget
};

export default EMISSION_FACTORS;
