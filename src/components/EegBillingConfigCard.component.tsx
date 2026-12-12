import React, {FC, useEffect, useState} from "react";
import {useForm} from "react-hook-form";
import {BillingConfig} from "../models/eeg.model";
import {
    IonButton,
    IonCard,
    IonChip,
    IonIcon,
    IonImg,
    IonLabel,
    IonToggle,
    useIonPopover
} from "@ionic/react";
import {useToasts} from "../store/hook/useToasts";
import {closeCircleOutline, imageOutline} from "ionicons/icons";
import {useAppDispatch, useAppSelector} from "../store";
import {billingConfigErrorSelector, billingConfigSelector} from "../store/billingConfig";
import UploadImagePopup from "./dialogs/uploadImage.popup";
import {useAccessGroups, useTenant} from "../store/hook/Eeg.provider";
import {selectedTenant} from "../store/eeg";
import {
    createBillingConfig,
    deleteImageBillingConfig,
    fetchBillingConfig,
    updateBillingConfig,
    uploadImageBillingConfig
} from "../store/billingConfig/actions";
import InputForm from "./form/InputForm.component";
import {Api} from "../service";
import {useConfirm} from "./core/useConfirm";
import {ccToEegOf, printIssuerPhoneOf} from "./EegBillingConfig.functions";

const EegBillingConfigCardComponent: FC = () => {


    const {isAdmin} = useAccessGroups()
    const {tenant} = useTenant()
    const billingConfig = useAppSelector(billingConfigSelector)
    const dispatcher = useAppDispatch();
    const billingConfigErrorMessage = useAppSelector(billingConfigErrorSelector);
    const [logoImageSrc, setLogoImageSrc] = useState('');

    const {handleSubmit, control, getValues, trigger, formState: {isDirty, dirtyFields}} =
        useForm({
            defaultValues: billingConfig!,
            values: billingConfig!,
            mode: "all",
        })
    
    const [uploadLogoPopover, dismissLogoUpload] = useIonPopover(UploadImagePopup, {
        tenant,
        imageType: 'logo',
        onDismiss: (data: any, role: string) => dismissLogoUpload(data, role)
    });
    //@TODO (low prio): Implement uploading of footer image also
    const [uploadFooterPopover, dismissFooterUpload] = useIonPopover(UploadImagePopup, {
        tenant,
        imageType: 'footer',
        onDismiss: (data: any, role: string) => dismissFooterUpload(data, role)
    });

    const onSubmit = (billingConfigData: BillingConfig) => {
        if (!billingConfigData) return;
        if (Object.keys(dirtyFields).length > 0) {
            // only on real success: the error toast comes from the reducer's errorMessage
            dispatcher(updateBillingConfig({tenant, billingConfig : billingConfigData}))
                .unwrap()
                .then(() => succesToast("Änderung gespeichert"))
                .catch(() => {});
        }
    }

    // platform#252/#305: a switch saves at once, with the form's current values and the value of the click (the form
    // saves on blur and only dirty fields). A failed save puts the switch back to the saved value: the saved value
    // did not change, so the switch would not render again by itself.
    const onToggle = async (toggle: HTMLIonToggleElement, name: 'ccToEeg' | 'printIssuerPhone', checked: boolean, saved: boolean) => {
        if (!billingConfig || !tenant) return
        // the form's current values, so a text edit saved at the same time is not overwritten; an invalid edit
        // (still marked in the form) is never sent with a switch: then the stored values go out
        const values = await trigger() ? getValues() : billingConfig
        dispatcher(updateBillingConfig({tenant, billingConfig: {...values, [name]: checked}}))
            .unwrap()
            .then(() => succesToast("Änderung gespeichert"))
            .catch(() => { toggle.checked = saved });
    }

    const onClickCreateBillingConfig = () : void => {
        if (!billingConfig && tenant) {
            dispatcher(createBillingConfig({tenant}));
        }
    }

    const toasts = useToasts()
    const confirm = useConfirm()

    const errorToast = (message: string) => toasts.error(message, 3500)
    const succesToast = (message: string) => toasts.success(message, 3500)

    useEffect( () => {
        if (billingConfigErrorMessage) {
            errorToast(billingConfigErrorMessage);
        }
    }, [billingConfigErrorMessage]);

    useEffect( () => {
        dispatcher(fetchBillingConfig({
            tenant: tenant
        }))
    }, [tenant])

    useEffect( () => {
        if (billingConfig && billingConfig.headerImageFileDataId) {
            Api.eegService.getImageBillingConfig(tenant, billingConfig, 'logo' )
                .then(imageBlob => setLogoImageSrc(URL.createObjectURL(imageBlob)));
        }
    }, [billingConfig])

    const onUploadImage = (data: any) => {
        if (data) {
            const [file, imageType] = data
            if (imageType && file && file.length === 1) {
                dispatcher(uploadImageBillingConfig({tenant, billingConfig:billingConfig!, imageType, file: file[0]}))
            }
        }
    }

    const onDeleteImage = (billingConfigId : string, imageType : 'logo' | 'footer') => {
        if (billingConfig && tenant) {
            confirm("Bild löschen", `Soll das Bild für ${imageType === 'logo' ? "das Logo" : "die Fußzeile"} gelöscht werden?`, "Löschen",
                () => dispatcher(deleteImageBillingConfig({billingConfig, imageType, tenant})))
        }
    }

    return (
        <div className={"eeg-property-card"}>
            <div className={"header"}>Abrechnungseinstellungen</div>
                <IonCard color="eeglight">
                    {
                        !billingConfig &&
                        <>
                            <IonButton onClick={() => onClickCreateBillingConfig()}>Abrechnungseinstellungen hinzufügen</IonButton>
                        </>
                    }


                    {
                        billingConfig &&
                        <form onBlur={handleSubmit(onSubmit)}>
                            <InputForm name={"beforeItemsTextInvoice"}
                                                label="Rechnungen: Text vor Positionen"
                                                control={control}
                                                type="text" readonly={!isAdmin}/>
                            <InputForm name={"afterItemsTextInvoice"}
                                                label="Rechnungen: Text nach Positionen"
                                                control={control}
                                                type="text" readonly={!isAdmin}/>
                            <InputForm name={"termsTextInvoice"}
                                                label="Rechnungen: Abschlusstext (z. B. für Bedingungen)"
                                                control={control}
                                                type="text" readonly={!isAdmin}/>
                            <InputForm name={"invoiceNumberPrefix"}
                                                label="Präfix für Rechnungsnummern"
                                                control={control}
                                                type="text" readonly={!isAdmin}/>
                            <InputForm name={"invoiceNumberStart"}
                                                label="Startwert für Rechnungsnummern"
                                                control={control}
                                                rules={{min: 0}}
                                                type="number" readonly={!isAdmin}/>

                            <InputForm name={"beforeItemsTextCreditNote"}
                                                label="Gutschriften für Mitgliedstyp Privat: Text vor Positionen"
                                                control={control}
                                                type="text" readonly={!isAdmin}/>
                            <InputForm name={"afterItemsTextCreditNote"}
                                                label="Gutschriften für Mitgliedstyp Privat: Text nach Positionen"
                                                control={control}
                                                type="text" readonly={!isAdmin}/>
                            <InputForm name={"termsTextCreditNote"}
                                                label="Gutschriften für Mitgliedstyp Privat: Abschlusstext"
                                                control={control}
                                                type="text" readonly={!isAdmin}/>
                            <InputForm name={"creditNoteNumberPrefix"}
                                                label="Präfix für Gutschriftennummern"
                                                control={control}
                                                type="text" readonly={!isAdmin}/>
                            <InputForm name={"creditNoteNumberStart"}
                                                label="Startwert für Gutschriftennummern"
                                                rules={{min: 0}}
                                                control={control}
                                                type="number" readonly={!isAdmin}/>

                            <InputForm name={"beforeItemsTextInfo"}
                                                label="Gutschriften für Mitgliedstyp Firma: Text vor Positionen"
                                                control={control}
                                                type="text" readonly={!isAdmin}/>
                            <InputForm name={"afterItemsTextInfo"}
                                                label="Gutschriften für Mitgliedstyp Firma: Text nach Positionen"
                                                control={control}
                                                type="text" readonly={!isAdmin}/>
                            <InputForm name={"termsTextInfo"}
                                                label="Gutschriften für Mitgliedstyp Firma: Abschlusstext"
                                                control={control}
                                                type="text" readonly={!isAdmin}/>

                            <InputForm name={"footerText"}
                                                label="Text für Fußzeile"
                                                control={control}
                                                type="text" readonly={!isAdmin}/>

                            <InputForm name={"documentNumberSequenceLength"}
                                                label="Dokumentennummer: Anzahl Stellen (wird mit führenden Nullen aufgefüllt)"
                                                rules={{min: 1, max: 6}}
                                                control={control}
                                                type="number" readonly={!isAdmin}/>
                        </form>
                    }

                    {
                        billingConfig &&
                        <div style={{padding: "0 16px 8px"}}>
                            <IonToggle checked={ccToEegOf(billingConfig)} disabled={!isAdmin} justify="start" labelPlacement="end"
                                       data-testid="ccToEeg"
                                       onIonChange={e => e.detail.checked !== ccToEegOf(billingConfig) && onToggle(e.target as HTMLIonToggleElement, "ccToEeg", e.detail.checked, ccToEegOf(billingConfig))}>
                                Kopie jeder Rechnungs-/Gutschrift-Mail an die EEG senden
                            </IonToggle>
                            <div style={{fontSize: "0.85em"}}>Der Versandbericht unter Nachrichten zeigt, welche Mails nicht versendet wurden.</div>
                            <IonToggle checked={printIssuerPhoneOf(billingConfig)} disabled={!isAdmin} justify="start" labelPlacement="end"
                                       data-testid="printIssuerPhone" style={{marginTop: "12px"}}
                                       onIonChange={e => e.detail.checked !== printIssuerPhoneOf(billingConfig) && onToggle(e.target as HTMLIonToggleElement, "printIssuerPhone", e.detail.checked, printIssuerPhoneOf(billingConfig))}>
                                Telefonnummer der EEG auf Belegen
                            </IonToggle>
                            <div style={{fontSize: "0.85em"}}>Gilt ab dem nächsten Abrechnungslauf, auch für den Kontaktblock der Mail.</div>
                        </div>
                    }

                    {
                        billingConfig &&
                        <>
                            <IonChip>
                                <IonIcon icon={imageOutline}></IonIcon>
                                <IonLabel
                                    onClick={(e: any) =>
                                        uploadLogoPopover({
                                            event: e,
                                            size: "auto",
                                            side: "bottom",
                                            alignment: "start",
                                            cssClass: "upload-popover",
                                            onDidDismiss: (e: CustomEvent) => onUploadImage(e.detail.data),
                                        })
                                    }
                                >Bild für Logo</IonLabel>
                                {
                                    billingConfig.headerImageFileDataId &&
                                        <IonIcon icon={closeCircleOutline}
                                        onClick={(e:any) => onDeleteImage(billingConfig.id, 'logo')}></IonIcon>
                                }
                            </IonChip>
                            {
                                billingConfig.headerImageFileDataId &&
                                <IonImg
                                    src={logoImageSrc}
                                    alt="Logo Bild"
                                ></IonImg>
                            }
                        </>
                    }
                </IonCard>
        </div>
)}

export default EegBillingConfigCardComponent;