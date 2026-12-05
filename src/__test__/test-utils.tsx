
import {act, render, RenderOptions} from "@testing-library/react";
import {configureStore} from "@reduxjs/toolkit";
import {AppStore, reducer} from "../store";
import React, {PropsWithChildren} from "react";
import { Provider } from 'react-redux'
import {FormProvider, useForm} from "react-hook-form";
import {onTestFinished} from "vitest";
import {Api} from "../service";

// This type interface extends the default options for render from RTL, as well
// as allows the user to specify other things such as initialState, store.
interface ExtendedRenderOptions extends Omit<RenderOptions, 'queries'> {
  preloadedState?: any
  store?: AppStore
}

export function renderWithProviders(
  ui: React.ReactElement,
  extendedRenderOptions: ExtendedRenderOptions = {},
  {
    preloadedState = {},
    // Automatically create a store instance if no store was passed in
    store = configureStore({ reducer, preloadedState }),
    ...renderOptions
  }: ExtendedRenderOptions = extendedRenderOptions
) {
  function Wrapper({ children }: PropsWithChildren<{}>): JSX.Element {
    return <Provider store={store}>{children}</Provider>
  }

  // Return an object with the store and all of RTL's query functions
  return { store, ...render(ui, { wrapper: Wrapper, ...renderOptions }) }
}

/**
 * Testing Library utility function to wrap tested component in React Hook Form
 * @param {ReactElement} ui A React component
 * @param objectParameters
 * @param {Object} objectParameters.defaultValues Initial form values to pass into
 * React Hook Form, which you can then assert against
 */
export function renderWithReactHookForm(ui: React.ReactElement, { defaultValues = {} } = {}) {
  let reactHookFormMethods = {};

  // @ts-ignore
  const Wrapper = ({ children }) => {
    const methods = useForm({ defaultValues });
    return <FormProvider {...methods}>{children}</FormProvider>;
  };

  return {
    ...render(ui, { wrapper: Wrapper }),
  };
}

/**
 * Replaces services of Api for the running test (call it in the test or in beforeEach); the former ones come back when
 * the test has finished, also when it failed (261205-mm2-4). Stubbed globals (vi.stubGlobal) are reset by the config
 * (unstubGlobals).
 */
export const stubApi = (services: Partial<typeof Api>) => {
  const former = {...Api}
  Object.assign(Api, services)
  onTestFinished(() => {
    for (const key of Object.keys(services) as (keyof typeof Api)[]) (Api as any)[key] = former[key]
  })
}

/** Lets pending promises and timers of 0 ms run, inside act (answers of stubbed services, effects). */
export const flush = () => act(async () => { await new Promise(r => setTimeout(r, 0)) })
