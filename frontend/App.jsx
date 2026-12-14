import { useEffect, useState } from "react";
import "./App.css";

const API = "https://blogplatform-backend-oo8e.onrender.com/api";
const categories = [
  "All Stories",
  "Technology",
  "Lifestyle",
  "Education",
  "Travel",
  "Personal",
  "Business"
];

const getToken = () => localStorage.getItem("blog-token");

async function apiRequest(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
    ...options.headers
  };

  const response = await fetch(`${API}${path}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || data.error || "Something went wrong.");
  }

  return data;
}

function App() {
  const [posts, setPosts] = useState([]);
  const [user, setUser] = useState(
    localStorage.getItem("blog-user") || ""
  );
  const [page, setPage] = useState("home");
  const [selectedPost, setSelectedPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [category, setCategory] = useState("All Stories");
  const [search, setSearch] = useState("");
  const [authMode, setAuthMode] = useState("login");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [authForm, setAuthForm] = useState({
    username: "",
    email: "",
    password: ""
  });

  const [postForm, setPostForm] = useState({
    title: "",
    content: "",
    category: "Technology"
  });

  const [commentText, setCommentText] = useState("");

  useEffect(() => {
    loadPosts();
  }, []);

  async function loadPosts() {
    try {
      const data = await apiRequest("/posts");
      setPosts(Array.isArray(data) ? data : data.posts || []);
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function handleAuth(event) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const endpoint =
        authMode === "register" ? "/register" : "/login";

      const payload =
        authMode === "register"
          ? authForm
          : {
              email: authForm.email,
              password: authForm.password
            };

      const data = await apiRequest(endpoint, {
        method: "POST",
        body: JSON.stringify(payload)
      });

      if (authMode === "register") {
        setMessage("Account created! Please log in.");
        setAuthMode("login");
      } else {
        localStorage.setItem("blog-token", data.access_token);
        localStorage.setItem(
          "blog-user",
          data.username || authForm.username || authForm.email
        );
        setUser(
          data.username || authForm.username || authForm.email
        );
        setPage("home");
        setMessage("Welcome back!");
        await loadPosts();
      }
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem("blog-token");
    localStorage.removeItem("blog-user");
    setUser("");
    setPage("home");
    setMessage("You have logged out.");
  }

  function openCreate() {
    setEditingId(null);
    setPostForm({
      title: "",
      content: "",
      category: "Technology"
    });
    setPage("write");
  }

  function editPost(post) {
    setEditingId(post.id);
    setPostForm({
      title: post.title || "",
      content: post.content || "",
      category: post.category || "Technology"
    });
    setPage("write");
  }

  async function savePost(event) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const endpoint = editingId
        ? `/posts/${editingId}`
        : "/posts";

      await apiRequest(endpoint, {
        method: editingId ? "PUT" : "POST",
        body: JSON.stringify(postForm)
      });

      setMessage(editingId ? "Article updated!" : "Article published!");
      setPage("home");
      setEditingId(null);
      await loadPosts();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function deletePost(postId) {
    if (!window.confirm("Are you sure you want to delete this article?")) {
      return;
    }

    try {
      await apiRequest(`/posts/${postId}`, {
        method: "DELETE"
      });
      setMessage("Article deleted.");
      setSelectedPost(null);
      setPage("home");
      await loadPosts();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function openArticle(post) {
    setSelectedPost(post);
    setPage("article");
    setCommentText("");

    try {
      const data = await apiRequest(`/posts/${post.id}/comments`);
      setComments(Array.isArray(data) ? data : data.comments || []);
    } catch (error) {
      setComments([]);
      setMessage(error.message);
    }
  }

  async function addComment(event) {
    event.preventDefault();

    if (!commentText.trim()) return;

    try {
      await apiRequest(`/posts/${selectedPost.id}/comments`, {
        method: "POST",
        body: JSON.stringify({ content: commentText })
      });

      setCommentText("");

      const data = await apiRequest(
        `/posts/${selectedPost.id}/comments`
      );

      setComments(Array.isArray(data) ? data : data.comments || []);
      setMessage("Comment added!");
    } catch (error) {
      setMessage(error.message);
    }
  }

  const visiblePosts = posts.filter((post) => {
    const matchesCategory =
      category === "All Stories" ||
      (post.category || "").toLowerCase() === category.toLowerCase();

    const matchesSearch =
      `${post.title || ""} ${post.content || ""}`
        .toLowerCase()
        .includes(search.toLowerCase());

    return matchesCategory && matchesSearch;
  });

  function shortText(content = "") {
    return content.length > 150
      ? `${content.slice(0, 150)}...`
      : content;
  }

  function formatDate(date) {
    if (!date) return "Recently published";
    const parsed = new Date(date);
    return Number.isNaN(parsed.getTime())
      ? "Recently published"
      : parsed.toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric"
        });
  }

  return (
    <div className="app-shell">
      <header className="navbar">
        <button className="brand" onClick={() => setPage("home")}>
          <span className="brand-mark">B.</span>
          <span>the daily<span className="brand-highlight">page</span></span>
        </button>

        <nav className="nav-links">
          <button onClick={() => setPage("home")}>Home</button>
          <button onClick={() => setPage("explore")}>Explore</button>
          {user && (
            <button onClick={openCreate}>Write a story</button>
          )}
        </nav>

        <div className="nav-actions">
          {user ? (
            <>
              <span className="welcome-user">Hello, {user}</span>
              <button className="outline-button" onClick={logout}>
                Log out
              </button>
            </>
          ) : (
            <>
              <button
                className="text-button"
                onClick={() => {
                  setAuthMode("login");
                  setPage("auth");
                }}
              >
                Sign in
              </button>
              <button
                className="primary-button"
                onClick={() => {
                  setAuthMode("register");
                  setPage("auth");
                }}
              >
                Get started
              </button>
            </>
          )}
        </div>
      </header>

      {message && (
        <div className="notice">
          <span>{message}</span>
          <button onClick={() => setMessage("")}>×</button>
        </div>
      )}

      {page === "home" && (
        <>
          <section className="hero">
            <div className="hero-copy">
              <span className="eyebrow">A SPACE FOR EVERY STORY</span>
              <h1>
                Ideas worth
                <br />
                <em>sharing.</em>
              </h1>
              <p>
                Discover thoughtful stories, fresh perspectives and
                ideas from people who love to write.
              </p>
              <div className="hero-actions">
                <button
                  className="primary-button large-button"
                  onClick={() => setPage("explore")}
                >
                  Explore stories <span>↗</span>
                </button>
                <button className="text-button" onClick={openCreate}>
                  Start writing →
                </button>
              </div>
            </div>

            <div className="hero-art">
              <div className="art-circle"></div>
              <div className="art-note">
                <span>THE ART OF</span>
                <strong>Storytelling</strong>
                <span>WORDS THAT MATTER ✳</span>
              </div>
              <div className="art-caption">VOL. 01 — READ SOMETHING GOOD</div>
            </div>
          </section>

          <section className="content-section">
            <div className="section-heading">
              <div>
                <span className="eyebrow">THE READING ROOM</span>
                <h2>Stories to get lost in.</h2>
              </div>
              <button className="text-button" onClick={() => setPage("explore")}>
                View all stories →
              </button>
            </div>

            <div className="category-row">
              {categories.map((item) => (
                <button
                  key={item}
                  className={category === item ? "category active" : "category"}
                  onClick={() => setCategory(item)}
                >
                  {item}
                </button>
              ))}
            </div>

            {visiblePosts.length === 0 ? (
              <div className="empty-state">
                <span className="empty-icon">✳</span>
                <h3>No stories just yet.</h3>
                <p>Be the first to share an idea with the community.</p>
                <button className="primary-button" onClick={openCreate}>
                  Write the first story
                </button>
              </div>
            ) : (
              <div className="post-grid">
                {visiblePosts.map((post, index) => (
                  <article className="post-card" key={post.id}>
                    <div className={`post-art post-art-${index % 4}`}>
                      <span>{post.category || "STORIES"}</span>
                      <strong>{String(index + 1).padStart(2, "0")}</strong>
                    </div>
                    <div className="post-info">
                      <div className="post-meta">
                        <span>{post.category || "General"}</span>
                        <span>{formatDate(post.created_at)}</span>
                      </div>
                      <h3>{post.title}</h3>
                      <p>{shortText(post.content)}</p>
                      <div className="post-footer">
                        <span>By {post.username || post.author || "Guest writer"}</span>
                        <button onClick={() => openArticle(post)}>
                          Read story ↗
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {page === "explore" && (
        <section className="content-section page-section">
          <span className="eyebrow">FIND YOUR NEXT READ</span>
          <h1 className="page-title">Explore stories.</h1>
          <p className="page-description">
            A collection of thoughts, experiences and ideas from our writers.
          </p>

          <input
            className="search-input"
            placeholder="Search stories or topics..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <div className="category-row">
            {categories.map((item) => (
              <button
                key={item}
                className={category === item ? "category active" : "category"}
                onClick={() => setCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="post-grid">
            {visiblePosts.map((post, index) => (
              <article className="post-card" key={post.id}>
                <div className={`post-art post-art-${index % 4}`}>
                  <span>{post.category || "STORIES"}</span>
                  <strong>{String(index + 1).padStart(2, "0")}</strong>
                </div>
                <div className="post-info">
                  <div className="post-meta">
                    <span>{post.category || "General"}</span>
                    <span>{formatDate(post.created_at)}</span>
                  </div>
                  <h3>{post.title}</h3>
                  <p>{shortText(post.content)}</p>
                  <div className="post-footer">
                    <span>By {post.username || post.author || "Guest writer"}</span>
                    <button onClick={() => openArticle(post)}>
                      Read story ↗
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {page === "auth" && (
        <section className="auth-section">
          <div className="auth-decoration">
            <span className="eyebrow">YOUR WORDS BELONG HERE</span>
            <h1>Every great story starts with a hello.</h1>
            <p>Join a community that believes every voice has something worth sharing.</p>
            <span className="auth-star">✳</span>
          </div>

          <form className="auth-card" onSubmit={handleAuth}>
            <span className="eyebrow">
              {authMode === "login" ? "WELCOME BACK" : "JOIN OUR COMMUNITY"}
            </span>
            <h2>{authMode === "login" ? "Sign in." : "Create an account."}</h2>
            <p>
              {authMode === "login"
                ? "Pick up where you left off."
                : "Start sharing your stories today."}
            </p>

            {authMode === "register" && (
              <label>
                Username
                <input
                  required
                  value={authForm.username}
                  onChange={(e) =>
                    setAuthForm({ ...authForm, username: e.target.value })
                  }
                  placeholder="Your name"
                />
              </label>
            )}

            <label>
              Email address
              <input
                type="email"
                required
                value={authForm.email}
                onChange={(e) =>
                  setAuthForm({ ...authForm, email: e.target.value })
                }
                placeholder="you@example.com"
              />
            </label>

            <label>
              Password
              <input
                type="password"
                required
                value={authForm.password}
                onChange={(e) =>
                  setAuthForm({ ...authForm, password: e.target.value })
                }
                placeholder="Enter your password"
              />
            </label>

            <button className="primary-button auth-submit" disabled={loading}>
              {loading
                ? "Please wait..."
                : authMode === "login"
                  ? "Sign in →"
                  : "Create account →"}
            </button>

            <div className="auth-switch">
              {authMode === "login"
                ? "New here?"
                : "Already have an account?"}
              <button
                type="button"
                onClick={() =>
                  setAuthMode(authMode === "login" ? "register" : "login")
                }
              >
                {authMode === "login" ? "Create account" : "Sign in"}
              </button>
            </div>
          </form>
        </section>
      )}

      {page === "write" && (
        <section className="write-section">
          <span className="eyebrow">THE WRITER'S DESK</span>
          <h1 className="page-title">
            {editingId ? "Edit your story." : "Tell your story."}
          </h1>
          <p className="page-description">
            Take your time. The world is ready to read what you have to say.
          </p>

          <form className="editor-card" onSubmit={savePost}>
            <label>
              Story title
              <input
                className="title-input"
                required
                maxLength={200}
                value={postForm.title}
                onChange={(e) =>
                  setPostForm({ ...postForm, title: e.target.value })
                }
                placeholder="Give your story a title..."
              />
            </label>

            <label>
              Choose a category
              <select
                value={postForm.category}
                onChange={(e) =>
                  setPostForm({ ...postForm, category: e.target.value })
                }
              >
                {categories.filter((c) => c !== "All Stories").map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>

            <label>
              Your story
              <textarea
                required
                rows="14"
                value={postForm.content}
                onChange={(e) =>
                  setPostForm({ ...postForm, content: e.target.value })
                }
                placeholder="Once upon a thought..."
              />
            </label>

            <div className="editor-footer">
              <span>Your voice. Your story. Your page.</span>
              <div>
                <button
                  type="button"
                  className="outline-button"
                  onClick={() => setPage("home")}
                >
                  Cancel
                </button>
                <button className="primary-button" disabled={loading}>
                  {loading
                    ? "Saving..."
                    : editingId
                      ? "Update story ↗"
                      : "Publish story ↗"}
                </button>
              </div>
            </div>
          </form>
        </section>
      )}

      {page === "article" && selectedPost && (
        <section className="article-section">
          <button className="back-button" onClick={() => setPage("home")}>
            ← Back to stories
          </button>

          <div className="article-header">
            <span className="eyebrow">
              {selectedPost.category || "STORY"}
            </span>
            <h1>{selectedPost.title}</h1>
            <div className="article-meta">
              <span>By {selectedPost.username || selectedPost.author || "Guest writer"}</span>
              <span>·</span>
              <span>{formatDate(selectedPost.created_at)}</span>
            </div>
          </div>

          <div className="article-cover">
            <span>THE DAILY PAGE ✳</span>
          </div>

          <div className="article-body">
            {selectedPost.content?.split("\n").map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>

          {user && (
            <div className="article-owner-actions">
              <button
                className="outline-button"
                onClick={() => editPost(selectedPost)}
              >
                Edit story
              </button>
              <button
                className="danger-button"
                onClick={() => deletePost(selectedPost.id)}
              >
                Delete story
              </button>
            </div>
          )}

          <div className="comments-section">
            <span className="eyebrow">JOIN THE CONVERSATION</span>
            <h2>Thoughts & comments.</h2>

            {user ? (
              <form className="comment-form" onSubmit={addComment}>
                <textarea
                  rows="3"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Share your thoughts..."
                  required
                />
                <button className="primary-button">Post comment ↗</button>
              </form>
            ) : (
              <p className="login-hint">
                Please sign in to join the conversation.
                <button onClick={() => setPage("auth")}>Sign in</button>
              </p>
            )}

            <div className="comment-list">
              {comments.length === 0 ? (
                <p className="muted-text">No comments yet. Start the conversation!</p>
              ) : (
                comments.map((comment) => (
                  <div className="comment-card" key={comment.id}>
                    <div className="comment-avatar">
                      {(comment.username || comment.author || "R")[0].toUpperCase()}
                    </div>
                    <div>
                      <strong>{comment.username || comment.author || "Reader"}</strong>
                      <p>{comment.content}</p>
                      <span>{formatDate(comment.created_at)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      )}

      <footer className="footer">
        <div className="footer-brand">
          <span className="brand-mark">B.</span>
          <span>the daily<span className="brand-highlight">page</span></span>
        </div>
        <p>Good stories make the world a little bigger.</p>
        <span>© 2026 The Daily Page · Made for storytellers.</span>
      </footer>
    </div>
  );
}

export default App;