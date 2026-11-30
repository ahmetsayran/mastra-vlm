import type { tr } from './tr';

export const en: typeof tr = {
  language: {
    toggle: 'Change language',
  },
  vlmAnalyses: {
    title: 'Photo Analysis',
    description:
      'Upload a photo and let the VLM agent analyze it. Your past analyses are listed below.',
    newAnalysis: 'New Analysis',
    empty: 'No analyses yet.',
    pagination: 'Showing {{start}} - {{end}} of {{total}} analyses',
    loadingList: 'Loading analyses...',
    loadingDetail: 'Loading analysis...',
    listError: 'Failed to fetch analyses',
    detailError: 'Failed to fetch analysis',
    createSuccess: 'Analysis completed',
    createError: 'Image could not be analyzed',
    columns: {
      image: 'Image',
      prompt: 'Question',
      result: 'Result',
      date: 'Date',
      actions: 'Actions',
      openMenu: 'Open menu',
      view: 'View',
    },
    upload: {
      description:
        'Upload a photo to be analyzed by the VLM agent. Supported formats: JPEG, PNG, WEBP, GIF (max 10MB).',
      dropHere: 'Drop the photo here...',
      dragDrop: 'Drag & drop a photo',
      clickToSelect: 'or click to select',
      preview: 'Preview',
      unknownType: 'Unknown type',
      promptLabel: 'Question (optional)',
      promptPlaceholder: 'If left empty, the photo is analyzed in detail',
      cancel: 'Cancel',
      analyzing: 'Analyzing...',
      analyze: 'Analyze',
    },
    detail: {
      title: 'Analysis Detail',
      back: 'Back',
    },
  },
};
