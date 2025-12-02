export interface ValidationErrors {
  [key: string]: string;
}

export class FormValidator {
  private errors: ValidationErrors = {};

  required(field: string, value: any, message?: string): this {
    if (!value || (typeof value === 'string' && value.trim() === '')) {
      this.errors[field] = message || `${this.formatFieldName(field)} is required`;
    }
    return this;
  }

  minLength(field: string, value: string, min: number, message?: string): this {
    if (value && value.length < min) {
      this.errors[field] = message || `${this.formatFieldName(field)} must be at least ${min} characters`;
    }
    return this;
  }

  maxLength(field: string, value: string, max: number, message?: string): this {
    if (value && value.length > max) {
      this.errors[field] = message || `${this.formatFieldName(field)} must be no more than ${max} characters`;
    }
    return this;
  }

  min(field: string, value: number, min: number, message?: string): this {
    if (value < min) {
      this.errors[field] = message || `${this.formatFieldName(field)} must be at least ${min}`;
    }
    return this;
  }

  max(field: string, value: number, max: number, message?: string): this {
    if (value > max) {
      this.errors[field] = message || `${this.formatFieldName(field)} must be no more than ${max}`;
    }
    return this;
  }

  email(field: string, value: string, message?: string): this {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (value && !emailRegex.test(value)) {
      this.errors[field] = message || `${this.formatFieldName(field)} must be a valid email address`;
    }
    return this;
  }

  date(field: string, value: string, message?: string): this {
    if (value && isNaN(Date.parse(value))) {
      this.errors[field] = message || `${this.formatFieldName(field)} must be a valid date`;
    }
    return this;
  }

  futureDate(field: string, value: string, message?: string): this {
    if (value) {
      const date = new Date(value);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (date < today) {
        this.errors[field] = message || `${this.formatFieldName(field)} cannot be in the past`;
      }
    }
    return this;
  }

  pastDate(field: string, value: string, message?: string): this {
    if (value) {
      const date = new Date(value);
      const today = new Date();
      today.setHours(23, 59, 59, 999);
      if (date > today) {
        this.errors[field] = message || `${this.formatFieldName(field)} cannot be in the future`;
      }
    }
    return this;
  }

  custom(field: string, condition: boolean, message: string): this {
    if (condition) {
      this.errors[field] = message;
    }
    return this;
  }

  private formatFieldName(field: string): string {
    return field.charAt(0).toUpperCase() + field.slice(1).replace(/([A-Z])/g, ' $1');
  }

  getErrors(): ValidationErrors {
    return this.errors;
  }

  isValid(): boolean {
    return Object.keys(this.errors).length === 0;
  }

  getError(field: string): string | undefined {
    return this.errors[field];
  }

  static validate(): FormValidator {
    return new FormValidator();
  }
}

// Helper hook for React components
export function useFormValidation() {
  const validateTimeOff = (data: {
    date: string;
    type: string;
    notes: string;
  }, existingEntries: any[] = []) => {
    const today = new Date().toISOString().split('T')[0];

    // Check for duplicate entries on the same date
    const duplicateEntry = existingEntries.find(entry => entry.date === data.date);

    return FormValidator.validate()
      .required('date', data.date)
      .date('date', data.date)
      .required('type', data.type)
      .maxLength('notes', data.notes, 500)
      .custom('date', !!duplicateEntry, 'You already have time off scheduled for this date')
      .getErrors();
  };

  const validateHours = (data: {
    hours: number;
    childCount: number;
  }) => {
    return FormValidator.validate()
      .required('hours', data.hours)
      .min('hours', data.hours, 0, 'Hours cannot be negative')
      .max('hours', data.hours, 24, 'Hours cannot exceed 24 per day')
      .required('childCount', data.childCount)
      .min('childCount', data.childCount, 1, 'Must care for at least 1 child')
      .max('childCount', data.childCount, 10, 'Cannot exceed 10 children')
      .getErrors();
  };

  const validateSchoolSchedule = (data: {
    date: string;
    type: string;
    notes: string;
  }, existingEntries: any[] = []) => {
    // Check for duplicate entries on the same date
    const duplicateEntry = existingEntries.find(entry => entry.date === data.date);

    return FormValidator.validate()
      .required('date', data.date)
      .date('date', data.date)
      .required('type', data.type)
      .maxLength('notes', data.notes, 500)
      .custom('date', !!duplicateEntry, 'You already have a school schedule entry for this date')
      .getErrors();
  };

  const validateNanny = (data: {
    name: string;
    hourlyRateSingleChild: number;
    hourlyRateTwoChildren: number;
    defaultWeeklyHours: number;
    allowedPTODays: number;
    allowedSickDays: number;
  }) => {
    return FormValidator.validate()
      .required('name', data.name)
      .minLength('name', data.name, 2)
      .maxLength('name', data.name, 100)
      .required('hourlyRateSingleChild', data.hourlyRateSingleChild)
      .min('hourlyRateSingleChild', data.hourlyRateSingleChild, 0.01, 'Rate must be greater than $0')
      .max('hourlyRateSingleChild', data.hourlyRateSingleChild, 1000, 'Rate cannot exceed $1000/hour')
      .required('hourlyRateTwoChildren', data.hourlyRateTwoChildren)
      .min('hourlyRateTwoChildren', data.hourlyRateTwoChildren, 0.01, 'Rate must be greater than $0')
      .max('hourlyRateTwoChildren', data.hourlyRateTwoChildren, 1000, 'Rate cannot exceed $1000/hour')
      .required('defaultWeeklyHours', data.defaultWeeklyHours)
      .min('defaultWeeklyHours', data.defaultWeeklyHours, 1, 'Weekly hours must be at least 1')
      .max('defaultWeeklyHours', data.defaultWeeklyHours, 168, 'Weekly hours cannot exceed 168')
      .required('allowedPTODays', data.allowedPTODays)
      .min('allowedPTODays', data.allowedPTODays, 0, 'PTO days cannot be negative')
      .max('allowedPTODays', data.allowedPTODays, 365, 'PTO days cannot exceed 365')
      .required('allowedSickDays', data.allowedSickDays)
      .min('allowedSickDays', data.allowedSickDays, 0, 'Sick days cannot be negative')
      .max('allowedSickDays', data.allowedSickDays, 365, 'Sick days cannot exceed 365')
      .getErrors();
  };

  return {
    validateTimeOff,
    validateHours,
    validateSchoolSchedule,
    validateNanny,
  };
}