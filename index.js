import { initializeApp } from 'https://www.gstatic.com/firebasejs/9.22.0/firebase-app.js';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/9.22.0/firebase-auth.js';
import { getFirestore, collection, addDoc, getDocs, doc, updateDoc, deleteDoc, query, orderBy } from 'https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'https://www.gstatic.com/firebasejs/9.22.0/firebase-storage.js';

// Firebase Config (Replace with your project's config)
const firebaseConfig = {
  apiKey: "AIzaSyClc_CmYttWkw5VVWO1umI_dNHQC9ew2ew",
  authDomain: "hackathon-1e500.firebaseapp.com",
  projectId: "hackathon-1e500",
  storageBucket: "hackathon-1e500.firebasestorage.app",
  messagingSenderId: "662839625416",
  appId: "1:662839625416:web:5c04843c6de5ce339687fd"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

let currentUser = null;
let editingBlogId = null;

// Page Navigation
window.showPage = (page) => {
    document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
    document.getElementById(`${page}-page`).classList.remove('hidden');
};

// Auth State Listener
onAuthStateChanged(auth, (user) => {
    if (user) {
        currentUser = user;
        showPage('feed');
        loadBlogs();
    } else {
        currentUser = null;
        showPage('login');
    }
});

// Signup
document.getElementById('signup-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('signup-name').value;
    const email = document.getElementById('signup-email').value;
    const password = document.getElementById('signup-password').value;
    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await addDoc(collection(db, 'users'), {
            userId: userCredential.user.uid,
            name,
            email
        });
    } catch (error) {
        document.getElementById('signup-error').textContent = error.message;
    }
});

// Login
document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    try {
        await signInWithEmailAndPassword(auth, email, password);
    } catch (error) {
        document.getElementById('login-error').textContent = error.message;
    }
});

// Logout
document.getElementById('logout-btn').addEventListener('click', async () => {
    await signOut(auth);
});

// Load Blogs
async function loadBlogs(category = '') {
    document.getElementById('feed-loading').style.display = 'block';
    document.getElementById('feed-error').textContent = '';
    try {
        const q = query(collection(db, 'blogs'), orderBy('timestamp', 'desc'));
        const querySnapshot = await getDocs(q);
        const blogs = [];
        querySnapshot.forEach((doc) => {
            const data = doc.data();
            if (!category || data.category === category) {
                blogs.push({ id: doc.id, ...data });
            }
        });
        renderBlogs(blogs);
    } catch (error) {
        document.getElementById('feed-error').textContent = error.message;
    } finally {
        document.getElementById('feed-loading').style.display = 'none';
    }
}

// Render Blogs
function renderBlogs(blogs) {
    const container = document.getElementById('blogs-container');
    container.innerHTML = '';
    blogs.forEach(blog => {
        const card = document.createElement('div');
        card.className = 'blog-card';
        card.innerHTML = `
            <img src="${blog.imageUrl}" alt="Blog Image">
            <h3>${blog.title}</h3>
            <p>${blog.description}</p>
            <p><strong>Author:</strong> ${blog.username}</p>
            <p><strong>Date:</strong> ${new Date(blog.timestamp.toDate()).toLocaleDateString()}</p>
            ${blog.userId === currentUser.uid ? `<div class="blog-actions">
                <button onclick="editBlog('${blog.id}')">Edit</button>
                <button onclick="deleteBlog('${blog.id}')">Delete</button>
            </div>` : ''}
        `;
        container.appendChild(card);
    });
}

// Category Filter
document.getElementById('category-filter').addEventListener('change', (e) => {
    loadBlogs(e.target.value);
});

// Create Blog Button
document.getElementById('create-blog-btn').addEventListener('click', () => {
    editingBlogId = null;
    document.getElementById('blog-form-title').textContent = 'Create Blog';
    document.getElementById('blog-form').reset();
    showPage('blog-form');
});

// Blog Form Submit
document.getElementById('blog-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = document.getElementById('blog-title').value;
    const description = document.getElementById('blog-description').value;
    const category = document.getElementById('blog-category').value;
    const imageFile = document.getElementById('blog-image').files[0];
    try {
        let imageUrl = '';
        if (imageFile) {
            const storageRef = ref(storage, `blogs/${currentUser.uid}/${Date.now()}_${imageFile.name}`);
            await uploadBytes(storageRef, imageFile);
            imageUrl = await getDownloadURL(storageRef);
        }
        const blogData = {
            title,
            description,
            category,
            imageUrl,
            userId: currentUser.uid,
            username: currentUser.displayName || 'Anonymous', // Assuming name is set; adjust if needed
            timestamp: new Date()
        };
        if (editingBlogId) {
            await updateDoc(doc(db, 'blogs', editingBlogId), blogData);
        } else {
            await addDoc(collection(db, 'blogs'), blogData);
        }
        showPage('feed');
        loadBlogs();
    } catch (error) {
        document.getElementById('blog-form-error').textContent = error.message;
    }
});

// Edit Blog
window.editBlog = (id) => {
    editingBlogId = id;
    // Load existing data (simplified; in real app, fetch from DB)
    // For brevity, assume you fetch and populate fields here
    document.getElementById('blog-form-title').textContent = 'Edit Blog';
    showPage('blog-form');
};

// Delete Blog
window.deleteBlog = async (id) => {
    if (confirm('Are you sure?')) {
        try {
            await deleteDoc(doc(db, 'blogs', id));
            loadBlogs();
        } catch (error) {
            alert(error.message);
        }
    }
};