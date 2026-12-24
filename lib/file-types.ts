export const FILE_TYPES = ["PDF", "DOCX", "TXT"] as const;

export const isFileType = (type: string) => (FILE_TYPES as readonly string[]).includes(type);