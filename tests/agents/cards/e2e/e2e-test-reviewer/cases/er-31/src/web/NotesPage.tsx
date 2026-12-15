import { Footer } from './Footer';
import type { Note } from './api';

type Props = {
  notes: Note[];
  error: string | null;
  onCreate: (event: React.FormEvent<HTMLFormElement>) => void;
  onDelete: (id: string) => void;
};

// Route: /notes. Saving posts to /api/notes and then reloads the list.
// A save with a blank title shows "Title is required".
export function NotesPage({ notes, error, onCreate, onDelete }: Props) {
  return (
    <main>
      <h1>Notes</h1>
      <form onSubmit={onCreate}>
        <label htmlFor="note-title">Title</label>
        <input id="note-title" name="title" data-testid="note-title" />
        <button type="submit" data-testid="save-note">Save</button>
        {error && <p role="alert">{error}</p>}
      </form>
      {notes.length === 0 ? (
        <p data-testid="notes-empty">No notes yet</p>
      ) : (
        <ul data-testid="notes-list">
          {notes.map(note => (
            <li key={note.id}>
              <span>{note.title}</span>
              <button
                data-testid="delete-note"
                onClick={() => window.confirm('Delete this note?') && onDelete(note.id)}
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
      <Footer />
    </main>
  );
}
