import React, {FC, useEffect, useRef} from "react";
import {IonTextarea} from "@ionic/react";
import {Control, useController} from "react-hook-form";

interface TextAreaFormProps {
  control: Control<any, any>
  name: string
  label: string
  readonly?: boolean
}

// A long text shown over several lines. It stays one paragraph: the invoice prints these texts as HTML, where a line
// break is not reliable, so Enter does nothing and pasted line breaks become spaces (platform#283).
const TextAreaForm: FC<TextAreaFormProps> = ({control, name, label, readonly}) => {
  const {field} = useController({control, name})
  const textarea = useRef<HTMLIonTextareaElement | null>(null)

  // written only when it differs, so the caret stays where it is while typing (as in Input.component)
  const shown = field.value ?? ""
  useEffect(() => {
    if (textarea.current && (textarea.current.value ?? "") !== shown) textarea.current.value = shown
  }, [shown])

  const onInput = (target: HTMLIonTextareaElement) => {
    const typed = target.value ?? ""
    const text = typed.replace(/\s*[\r\n]+\s*/g, " ")
    if (text !== typed) target.value = text
    field.onChange(text || null)
  }

  return (
    <div className={"form-element"}>
      <IonTextarea fill="outline" labelPlacement="floating" autoGrow rows={1}
                   name={name} label={label} readonly={readonly}
                   ref={element => { textarea.current = element; field.ref(element) }}
                   onKeyDown={e => { if (e.key === "Enter") e.preventDefault() }}
                   onIonInput={e => onInput(e.target as HTMLIonTextareaElement)}/>
    </div>
  )
}

export default TextAreaForm;
