import React, {FC} from "react";
import DatePicker from "react-datepicker";
import {Control, FieldError, useController} from "react-hook-form";

import "./DatePickerForm.element.scss"
import {DATE_PICKER_EXAMPLE, DATE_PICKER_PROPS, toDayString} from "../../util/DateFormat.util";
import DateTextInput from "./DateTextInput.component";
import {useDateOnLeave} from "./useDateOnLeave.hook";

interface DatePickerFormProps {
  control: Control<any, any>,
  name: string,
  label: string,
  placeholder?: string,
  rules?: object,
  error?: FieldError,
  disabled?: boolean,
  // days outside cannot be chosen in the calendar; a typed day outside is for the rules to reject
  minDate?: Date,
  maxDate?: Date,
  // a line under the field, e.g. what the date means
  hint?: string,
  onChangeDate?: (name: string, value: any, event?: any) => void
}

const DatePickerFormElement: FC<DatePickerFormProps> = ({name, control, rules, label, placeholder, error, disabled, minDate, maxDate, hint, onChangeDate}) => {

  const {field} = useController({name, control, rules})
  const stored = typeof field.value === 'string' ? (field.value ? new Date(field.value) : undefined) : field.value instanceof Date ? field.value : undefined

  // The form gets the day as "YYYY-MM-DD", not as Date: a Date of local midnight serialises as the UTC time of the day
  // before ("2027-01-01" went out as "2026-12-31T23:00:00.000Z"), and the backend keeps the date part of it
  const {picker, onTyping, pickerProps} = useDateOnLeave(stored, (date) => {
    const day = toDayString(date)
    field.onChange(day)
    onChangeDate && onChangeDate(name, day)
  })

  return (
    <div className="form-element">
      <DatePicker
        name={name}
        customInput={<DateTextInput label={label} onTyping={onTyping}/>}
        placeholderText={placeholder + " " + DATE_PICKER_EXAMPLE}
        disabled={disabled}
        minDate={minDate}
        maxDate={maxDate}
        {...pickerProps}
        {...DATE_PICKER_PROPS}
        ref={(instance) => {
          (picker as React.MutableRefObject<DatePicker | null>).current = instance
          // the form calls focus() on the first invalid field; the picker has none, so the submit threw and the error did
          // not show. Nothing to do here: setFocus() would open the calendar over the message, and in a form that
          // saves on every change (MeterForm) take the focus away from the field being edited
          field.ref(instance && {focus: () => {}})
        }}
        portalId="root-portal"
      />
      {hint && <div className={"hint-line"}>{hint}</div>}
      {error && <div className={"error-line"}>{error.message}</div>}
    </div>
  )
}
export default DatePickerFormElement;