export type TermId = "spring" | "fall";

export interface TermConfig {
    id: TermId;
    label: string;
    title: string;
    csvUrl: string;
    storageKey: string;
}

export const LEGACY_WEIGHT_STORAGE_KEY = "quiz_word_weights";

export const TERMS: Record<TermId, TermConfig> = {
    spring: {
        id: "spring",
        label: "前期",
        title: "情報英語 前期",
        csvUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vTZK94Np5GThhh8Ffk_XivRHo92R_71f37rDWGxCGqN0wDwk-tGd8Gsg1zA4-4UcjCD3846w--XNnGZ/pub?output=csv",
        storageKey: "quiz_word_weights_spring"
    },
    fall: {
        id: "fall",
        label: "後期",
        title: "情報英語 後期",
        csvUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQ8Lm_4fuJMzvJ_6XHC-p0HUMEXC92jniU30Yn2hbVidC2cgoiwA4boYBqcKObjA4bRK05Fd4t2Sdf0/pub?output=csv",
        storageKey: "quiz_word_weights_fall"
    }
};

export const TERM_LIST: TermConfig[] = [TERMS.spring, TERMS.fall];
