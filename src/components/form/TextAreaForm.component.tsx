import React, {FC, useEffect, useRef} from "react";
import {IonTextarea} from "@ionic/react";
import {Control, useController} from "react-hook-form";

import "./form-element.css";

const oneParagraph = (text: string) => text.replace(/\s*[\r\n]+\s*/g, " ")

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

  const onInput = (target: HTMLIonTextareaElement, native?: HTMLTextAreaElement | null) => {
    const typed = target.value ?? ""
    const text = oneParagraph(typed)
    if (text !== typed) {
      // writing the value moves the caret to the end: put it back behind the text it followed
      const caret = oneParagraph(typed.slice(0, native?.selectionStart ?? typed.length)).length
      target.value = text
      native?.setSelectionRange(caret, caret)
    }
    field.onChange(text || null)
  }

  return (
    <div className={"form-element"}>
      <IonTextarea fill="outline" labelPlacement="floating" autoGrow rows={1}
                   name={name} label={label} readonly={readonly}
                   ref={element => { textarea.current = element; field.ref(element) }}
                   onKeyDown={e => { if (e.key === "Enter") e.preventDefault() }}
                   onIonInput={e => onInput(e.target as HTMLIonTextareaElement, e.detail.event?.target as HTMLTextAreaElement | undefined)}/>
    </div>
  )
}

export default TextAreaForm;
