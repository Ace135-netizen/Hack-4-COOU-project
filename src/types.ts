export interface Flashcard {
  id: number;
  question: string;
  answer: string;
}

export interface StudyWorkspace {
  study_guide_markdown: string;
  flashcards: Flashcard[];
}
