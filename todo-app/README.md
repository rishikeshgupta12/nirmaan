# TodoSync - Modern Todo List with Device Sync

A beautiful, responsive todo list application with real-time synchronization across devices using unique 6-character keys. No login required!

![TodoSync Demo](https://via.placeholder.com/800x400/3B82F6/FFFFFF?text=TodoSync+Demo)

## ✨ Features

### 🔄 **Unique Key-Based Sync**
- **6-character alphanumeric keys** for easy sharing across devices
- **Real-time synchronization** using Firebase Realtime Database
- **No login required** - just enter your key on any device
- **Cross-platform support** - works on phone, tablet, laptop, desktop

### 📱 **Modern UI/UX**
- **Clean, minimal design** with smooth animations
- **Dark/Light mode** toggle with system preference detection
- **Responsive design** - perfect on mobile and desktop
- **Smooth transitions** and micro-interactions using Framer Motion

### ✅ **Core Todo Features**
- **Add, edit, delete** todos with inline editing
- **Mark as complete** with satisfying animations
- **Drag & drop reordering** for organizing tasks
- **Filter todos** by All, Active, or Completed
- **Character limit** with visual feedback

### 💾 **Data Management**
- **Local storage fallback** for offline use
- **Export/Import** todos as JSON
- **Offline notifications** with automatic sync when back online
- **Data persistence** across browser sessions

### 🎨 **Technical Highlights**
- **React 19** with functional components and hooks
- **TailwindCSS** for utility-first styling
- **Firebase Realtime Database** for sync
- **Framer Motion** for animations
- **@dnd-kit** for drag-and-drop functionality

## 🚀 Quick Start

### Prerequisites
- Node.js 16+ and npm
- Firebase project (for real-time sync)

### Installation

1. **Clone and install dependencies:**
```bash
git clone <your-repo-url>
cd todo-app
npm install
```

2. **Configure Firebase:**
   - Create a Firebase project at [Firebase Console](https://console.firebase.google.com/)
   - Enable Realtime Database
   - Copy your config and update `src/firebase.js`:

```javascript
const firebaseConfig = {
  apiKey: "your-api-key",
  authDomain: "your-project.firebaseapp.com",
  databaseURL: "https://your-project-default-rtdb.firebaseio.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "123456789",
  appId: "your-app-id"
};
```

3. **Run the development server:**
```bash
npm run dev
```

4. **Open your browser:**
   - Visit `http://localhost:5173`
   - Start adding todos!

## 🔧 How It Works

### Device Synchronization

1. **First Visit:** App generates a random 6-character key (e.g., `ABC123`)
2. **Share Key:** Copy your key and enter it on other devices
3. **Real-time Sync:** Changes sync instantly across all connected devices
4. **Offline Mode:** Changes save locally and sync when back online

### Key Management

```javascript
// Generate new key
const newKey = generateUniqueKey(); // Returns: "XYZ789"

// Switch to existing key
switchUserKey("ABC123"); // Load todos from this key

// Validate key format
validateKey("ABC123"); // Returns: true/false
```

### Data Structure

```javascript
// Firebase structure
{
  "todos": {
    "ABC123": {
      "todoId1": {
        "text": "Learn React",
        "completed": false,
        "createdAt": 1640000000000,
        "order": 0
      }
    }
  }
}
```

## 🎯 Usage Guide

### Basic Operations
- **Add Todo:** Type in the input field and press Enter or click +
- **Edit Todo:** Click on any todo text to edit inline
- **Complete Todo:** Click the circle icon to mark as done
- **Delete Todo:** Hover over todo and click the trash icon
- **Reorder:** Drag and drop todos to rearrange

### Sync Across Devices
1. **Get Your Key:** Click the key button in the header
2. **Share Key:** Copy the 6-character code
3. **On New Device:** Click settings, enter your key, and hit "Switch"
4. **Instant Sync:** All your todos appear immediately!

### Import/Export
- **Export:** Settings → Export Todos → Saves JSON file
- **Import:** Settings → Import Todos → Paste JSON data

## 🏗️ Project Structure

```
src/
├── components/
│   ├── Header.jsx          # App header with theme toggle
│   ├── KeyManager.jsx      # Sync key management modal
│   ├── TodoInput.jsx       # Add new todos
│   ├── TodoList.jsx        # List with filtering and drag-drop
│   ├── TodoItem.jsx        # Individual todo with editing
│   ├── SortableItem.jsx    # Drag-drop wrapper
│   └── OfflineStatus.jsx   # Network status indicator
├── contexts/
│   ├── TodoContext.jsx     # Todo state management
│   └── ThemeContext.jsx    # Dark/light mode
├── utils/
│   └── keyGenerator.js     # Key generation utilities
├── firebase.js             # Firebase configuration
└── App.jsx                 # Main app component
```

## 🔧 Configuration

### Environment Variables
Create a `.env` file for sensitive Firebase config:

```env
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_DATABASE_URL=https://your-project-default-rtdb.firebaseio.com
VITE_FIREBASE_PROJECT_ID=your-project-id
```

### Customization
- **Colors:** Edit `tailwind.config.js` for custom color schemes
- **Animations:** Modify `framer-motion` configs in components
- **Key Length:** Change in `utils/keyGenerator.js` (update validation too)

## 📱 Mobile Experience

- **Touch-friendly:** Large tap targets and gestures
- **Responsive:** Adapts to all screen sizes
- **PWA-ready:** Add to home screen capability
- **Offline-first:** Works without internet connection

## 🔒 Privacy & Security

- **No user accounts:** No personal data collected
- **Firebase rules:** Recommend setting up security rules
- **Local storage:** Data cached locally for offline use
- **No tracking:** No analytics or third-party scripts

## 🛠️ Development

### Scripts
```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build
npm run lint         # Run ESLint
```

### Building for Production
```bash
npm run build
# Deploy the 'dist' folder to your hosting service
```

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **React Team** for the amazing framework
- **TailwindCSS** for utility-first CSS
- **Firebase** for real-time database
- **Framer Motion** for smooth animations
- **Heroicons** for beautiful icons

---

**Made with ❤️ using React, TailwindCSS, and Firebase**

*No login required, just pure productivity!*
