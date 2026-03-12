# Implementation Roadmap

## Phase 1: Core Task Management

### Foundation & Setup
- [ ] Set up React + TypeScript project with Vite
- [ ] Configure Tailwind CSS and design system
- [ ] Set up FastAPI backend with SQLite database
- [ ] Create SQLAlchemy models for core entities (Task, Comment, Note, DateNote)
- [ ] Implement basic routing (Tasks, Notes, Calendar, Search, Options)

### Task List & Details
- [ ] Create Task model and API endpoints
- [ ] **Task list screen layout**: Top two thirds of the screen shows the task list; bottom one third shows the selected task detail (or placeholder when none selected).
- [ ] Implement TaskList component with columns:
  - Completed Checkbox
  - Task Title
  - Priority (High, default:Medium, Low)
  - Status (default:Not Started, In Progress, On hold, Completed)
  - Category (max 15 chars, uppercase, auto-complete from existing categories)
  - Due Date (Default: today)
- [ ] Implement TaskDetail component with fields:
  - Task Title
  - Priority (High, default:Medium, Low)
  - Status (default:Not Started, In Progress, On hold, Completed)
  - Category
  = Due Date (Default: today)
  - Task Details (rich text editor)
  - Comment Log (timestamped single-line comments)
- [ ] Screen Appearance
  - Overall look and feel is minimal, with a dark style but not too flat
  - Main Screen has the following components:
    = **Task bar** at the top. Layout (left to right):
      - **Left-aligned** (always visible): Tasks, Notes, Calendar, Options. Same reflective style as Category/Profile, fixed width (15ch). Button colours (Tailwind): Tasks dark-cyan | Notes tea-green | Calendar prussian-blue | Options dark-garnet.
      - **Center** (flexible): Search input fills all space between Options and Category. Dark navy background; live search; clear (×) when text entered.
      - **Right-aligned** (always visible): Filter button (espresso), Profile toggle (coffee-bean). Both fixed width (15ch).
    - In Task/Notes Mode: Taking top two thirds of screen: List, with items specified. List can be sorted by clicking column header. Clicking header again reverses search order (and direction of indicator arrow)
      - Bottom two thirds of screen: Task Note Detail. Taking the full width of the screen.
- [ ] **New task behaviour**: Due date defaults to today; focus starts in the Title field (so Ctrl+N then immediate typing works); Enter in Title moves focus to Details; Ctrl+S submits the task and returns focus to the task list.
- [ ] **Navigation Behaviour**: 
- [ ] Implement keyboard based navigation:
  - Focus can be either on the task list or the task detail
  - Switch focus between task list and task detail: Ctrl + Tab
  - When focus on task list:
    - Up/down arrow keys to select task
    - Space bar to immediately change status to 'Completed' if status is not Completed or to 'Not Started' if status is Completed
    - left/right arrow keys to cycle Status: Not Started -> In Progress -> On Hold -> Completed -> Not Started
  - When focus on task detail:
    - Tab to cycle through fields


### Notes System
- [ ] Create Note model and API endpoints
- [ ] Implement NotesList component with columns:
  - Note Title (left justified, fills remaining space)
  - Category (right justified, fixed width 15ch, to the left of Last Modified)
  - Last Modified (right justified, fixed width sufficient for full date display)
- [ ] Implement NotesDetail component (same style as TaskDetail – no labels above fields, placeholders in inputs):
  - Row 1: Title (flex) | Category (right justified, fixed width 15ch) on same line
  - Content textarea (no label, placeholder in box)
- [ ] Add keyboard navigation for notes list

## Phase 2: Calendar Integration

### Calendar View
- [ ] Implement monthly calendar component
- [ ] Add date note attachment functionality
- [ ] Display attached notes on calendar dates
- [ ] Color-code dates with attached notes
- [ ] **Ctrl+N** adds a new calendar note; defaults to the selected date; create dialog allows changing the attachment date
- [ ] **Split layout**: Top two thirds shows calendar; bottom one third shows notes area (consistent with Tasks/Notes)
- [ ] **Clicking a date** selects it and displays its notes in the lower pane
- [ ] **Clicking a note** opens it for editing in the detail pane (title, category, content); auto-save on change/blur

### Search System
- [ ] Implement universal search across tasks, notes, and date notes
- [ ] Search input field in task bar (between Options and Category); live search as user types; clear (×) button when text entered
- [ ] When text is typed: main pane clears and shows matching items (Title + Type)
- [ ] Search matches: task title/details/comments; note title/content; calendar note title
- [ ] Clicking result switches to that mode (Tasks/Notes/Calendar) and selects the item
- [ ] Pressing clear (×) reverts to previous mode

## Phase 3: Advanced Features & Polish

### User Preferences
- [ ] Implement Options tab with configuration options:
  - Hide Completed Tasks (toggle)
  - Default Sort Column selection
  - Import/Export/Clear Database functionality
- [ ] Add user profile management
- [ ] Implement theme switching (light/dark)

### Performance Optimization
- [ ] Implement virtualized lists for large datasets
- [ ] Add loading states and skeleton screens
- [ ] Optimize API queries with proper indexing
- [ ] Implement client-side caching

### Testing & Bug Fixing
- [ ] Write unit tests for core components
- [ ] Implement integration tests for critical user flows
- [ ] Perform accessibility audit
- [ ] Fix remaining bugs and edge cases

## Acceptance Criteria

### Core Functionality
- **Profiles**
  - All tasks, notes, and calendar notes are classified as Work or Personal
  - Profile toggle button (RGB 202,202,170; reflective finish, fixed width) in task bar switches between Work and Personal
  - Lists and search filter by current profile

- **Task Management**
  - User can create, edit, delete tasks
  - New task: due date defaults to today; focus in Title (Ctrl+N then type); Enter moves to Details; Ctrl+S saves and returns to list
  - Task list view: Split in the following ratio: Top two thirds shows list, bottom one third shows selected task detail (or “select a task” placeholder)
  - User can change task priority and status
  - User can add detailed notes to tasks
  - User can add timestamped comments to tasks
  - User can filter tasks by status, priority, and category
  - Category field: max 15 characters, uppercase only, dynamic auto-complete against previously entered categories
  - Task bar: Button colours (Tailwind) – Tasks dark-cyan | Notes tea-green | Calendar prussian-blue | Options dark-garnet | Filter espresso | Profile coffee-bean. All buttons fixed width 15ch, reflective style; always visible.

### Notes System
  - Notes list view: Top two thirds shows Notes list, bottom one third shows detail
  - Notes list columns: Title (left, flex); Category (right, 15ch); Last Modified (right, fixed width for full date)
  - Notes detail: Same style as Task detail – no labels above fields; auto-save on change and blur (like tasks); Ctrl+S to save immediately and return focus to list (no Save button); no Delete button – notes deleted by pressing 'd' when selected in list; Title and Category on same line (Title flex, Category left justified 15ch); Content textarea with placeholder
  - User can create, edit, delete notes
  - User can categorize notes (category: max 15 chars, uppercase, auto-complete from existing categories)
  - User can edit note content with rich text formatting
  - User can view note history via last modified timestamp

### Calendar Integration
  - User can view monthly calendar
  - User can attach notes to specific dates
  - Dates with attached notes are visually distinct
  - **Ctrl+N** adds a new calendar note; defaults to the selected date; create dialog allows changing the attachment date (dd/mm/yyyy)
  - **Split layout**: Top two thirds shows calendar; bottom one third shows notes area (consistent with Tasks/Notes)
  - **Clicking a date** selects it and displays its notes in the lower pane
  - **Clicking a note** opens it for editing in the detail pane (title, category, content); auto-save on change/blur; User can navigate from calendar to note details

### Search System
  - Search input in task bar (fills space between Options and Category, dark navy background); live search as text is typed; clear (×) when text entered
  - When text is typed (any mode): main pane clears and shows matching items as Title + Type (Task, Note, Calendar Note)
  - Matches: task title, details, comments; note title, content; calendar note title
  - Clicking a result switches to that mode and selects the item
  - Pressing clear (×) reverts to previous mode
  - Search respects current profile (Work/Personal)

### Keyboard Navigation
  - All primary actions accessible via keyboard
  - Consistent keyboard shortcuts documented (Ctrl+N new task/note/calendar note, Ctrl+S save and return to list, Enter in title moves to Details)
  - Focus management: new task form starts with focus in Title; Enter in Title moves to Details
  - Task list screen: top half list, bottom half detail
  - Accessible modals and dialogs

### Performance
  - Application loads quickly (<2s for initial load)
  - Smooth scrolling for large lists
  - Responsive interface on all screen sizes
  - Efficient database queries (<100ms response time)