/**
 * Reusable form validation helpers
 */

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

export function validateTripForm(values) {
  const errors = {};
  if (!values.trip_name?.trim()) {
    errors.trip_name = 'Trip name is required.';
  }
  if (!values.starting_city?.trim()) {
    errors.starting_city = 'Starting city is required.';
  }
  if (!values.destination_id) {
    errors.destination_id = 'Please select a winter destination.';
  }
  if (!values.start_date) {
    errors.start_date = 'Start date is required.';
  }
  if (!values.end_date) {
    errors.end_date = 'End date is required.';
  }
  if (values.start_date && values.end_date && values.end_date < values.start_date) {
    errors.end_date = 'End date cannot be earlier than start date.';
  }
  const travellers = Number(values.travellers);
  if (!Number.isInteger(travellers) || travellers < 1 || travellers > 50) {
    errors.travellers = 'Travellers must be between 1 and 50.';
  }
  const budget = Number(values.total_budget);
  if (!Number.isFinite(budget) || budget <= 0) {
    errors.total_budget = 'Total budget must be greater than 0.';
  }
  if (!values.currency?.trim()) {
    errors.currency = 'Currency is required.';
  }
  return errors;
}

export function validateActivityForm(values) {
  const errors = {};
  if (!values.activity_name?.trim()) {
    errors.activity_name = 'Activity name is required.';
  }
  if (!values.location_name?.trim()) {
    errors.location_name = 'Location name is required.';
  }
  if (!values.start_time) {
    errors.start_time = 'Start time is required.';
  }
  if (!values.end_time) {
    errors.end_time = 'End time is required.';
  }
  if (values.start_time && values.end_time && values.end_time <= values.start_time) {
    errors.end_time = 'End time must be after start time.';
  }
  const cost = Number(values.estimated_cost);
  if (!Number.isFinite(cost) || cost < 0) {
    errors.estimated_cost = 'Estimated cost must be 0 or higher.';
  }
  return errors;
}

export function validatePackingForm(values) {
  const errors = {};
  if (!values.item_name?.trim()) {
    errors.item_name = 'Item name is required.';
  }
  if (!values.category?.trim()) {
    errors.category = 'Category is required.';
  }
  const qty = Number(values.quantity);
  if (!Number.isInteger(qty) || qty < 1 || qty > 99) {
    errors.quantity = 'Quantity must be between 1 and 99.';
  }
  return errors;
}

export function validateBudgetForm(values) {
  const errors = {};
  const fields = [
    'transport_cost',
    'accommodation_cost',
    'food_cost',
    'activities_cost',
    'other_cost',
  ];
  fields.forEach((f) => {
    const val = Number(values[f]);
    if (!Number.isFinite(val) || val < 0) {
      errors[f] = 'Cost must be 0 or greater.';
    }
  });
  return errors;
}
