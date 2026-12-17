// Every test gets an in-memory IndexedDB (fake-indexeddb). Tests that open the app database
// call resetTestDb() from src/test/db.ts to start from a clean state.
import 'fake-indexeddb/auto'
