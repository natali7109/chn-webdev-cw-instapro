import { renderHeaderComponent } from "./header-component.js";
import { goToPage, posts as allPosts } from "../index.js";
import { toggleLike } from "../api.js";
import { POSTS_PAGE } from "../routes.js";

function getToken() {
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  if (user.token) {
    return `Bearer ${user.token}`;
  }
  return undefined;
}

function escapeHtml(str) {
  if (!str) return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function renderUserPostsPageComponent({
  appEl,
  userId,
  userName,
}) {
  const userPosts = allPosts.filter((post) => post.user.id === userId);

  console.log(`Посты пользователя ${userName} (${userId}):`, userPosts.length);

  const updatePostInDOM = (postId, updatedPost) => {
    const postElement = document.querySelector(
      `.post[data-post-id="${postId}"]`
    );
    if (postElement) {
      const likeButtonImg = postElement.querySelector(".like-button img");
      const likesCountSpan = postElement.querySelector(
        ".post-likes-text strong"
      );
      if (likeButtonImg) {
        likeButtonImg.src = updatedPost.isLiked
          ? "./assets/images/like-active.svg"
          : "./assets/images/like-not-active.svg";
      }
      if (likesCountSpan) {
        likesCountSpan.textContent = updatedPost.likes?.length || 0;
      }
    }
  };

  const render = () => {
    if (!userPosts || userPosts.length === 0) {
      appEl.innerHTML = `
        <div class="page-container">
          <div class="header-container"></div>
          <div style="text-align: center; padding: 60px 20px;">
            <h2 style="margin-bottom: 20px;">${escapeHtml(userName)}</h2>
            <p style="color: #888; margin-bottom: 30px;">У этого пользователя пока нет постов</p>
            <button id="back-to-posts" class="submit-button" style="padding: 10px 20px; cursor: pointer;">На главную</button>
          </div>
        </div>
      `;
      renderHeaderComponent({
        element: document.querySelector(".header-container"),
      });

      const backBtn = document.getElementById("back-to-posts");
      if (backBtn) backBtn.onclick = () => goToPage(POSTS_PAGE);
      return;
    }

    const postsHtml = userPosts
      .map((post) => {
        const isLiked = post.isLiked || false;
        const likeImageSrc = isLiked
          ? "./assets/images/like-active.svg"
          : "./assets/images/like-not-active.svg";
        const likesCount = post.likes?.length || 0;
        const date = new Date(post.createdAt);
        const dateStr = date.toLocaleString();
        const avatarUrl =
          post.user.avatarUrl ||
          "https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y";
        const imageUrl = post.imageUrl || "https://via.placeholder.com/300";

        return `
        <li class="post" data-post-id="${post.id}">
          <div class="post-header">
            <img src="${escapeHtml(avatarUrl)}" class="post-header__user-image">
            <p class="post-header__user-name">${escapeHtml(post.user.name)}</p>
          </div>
          <div class="post-image-container">
            <img class="post-image" src="${escapeHtml(imageUrl)}">
          </div>
          <div class="post-likes">
            <button data-post-id="${post.id}" class="like-button">
              <img src="${likeImageSrc}">
            </button>
            <p class="post-likes-text">
              Нравится: <strong>${likesCount}</strong>
            </p>
          </div>
          <p class="post-text">
            <span class="user-name">${escapeHtml(post.user.name)}</span>
            ${escapeHtml(post.description)}
          </p>
          <p class="post-date">
            ${dateStr}
          </p>
        </li>
      `;
      })
      .join("");

    appEl.innerHTML = `
      <div class="page-container">
        <div class="header-container"></div>
        <h2 style="text-align: center; margin: 20px;">Посты пользователя: ${escapeHtml(
          userName
        )}</h2>
        <ul class="posts">${postsHtml}</ul>
        <div style="text-align: center; padding: 20px;">
          <button id="back-to-posts" class="submit-button" style="padding: 10px 20px; cursor: pointer;">На главную</button>
        </div>
      </div>
    `;

    renderHeaderComponent({
      element: document.querySelector(".header-container"),
    });

    const backBtn = document.getElementById("back-to-posts");
    if (backBtn) backBtn.onclick = () => goToPage(POSTS_PAGE);

    // Лайки
    for (let likeButton of document.querySelectorAll(".like-button")) {
      likeButton.addEventListener("click", async (event) => {
        event.stopPropagation();
        const postId = likeButton.dataset.postId;
        const postIndex = userPosts.findIndex((p) => p.id === postId);
        if (postIndex === -1) return;

        const currentPost = userPosts[postIndex];
        const wasLiked = currentPost.isLiked;
        const currentUser = JSON.parse(localStorage.getItem("user") || "{}");

        const updatedPost = {
          ...currentPost,
          isLiked: !wasLiked,
          likes: wasLiked
            ? (currentPost.likes || []).filter((l) => l.id !== currentUser.id)
            : [...(currentPost.likes || []), { id: currentUser.id }],
        };

        // Обновляем локально
        userPosts[postIndex] = updatedPost;
        updatePostInDOM(postId, updatedPost);

        const globalIndex = allPosts.findIndex((p) => p.id === postId);
        if (globalIndex !== -1) allPosts[globalIndex] = updatedPost;

        // Отправляем на сервер, но НЕ обновляем из ответа
        try {
          await toggleLike({ token: getToken(), postId });
          console.log("Запрос на сервер отправлен");
        } catch (error) {
          console.error("Ошибка лайка:", error);
          // Откат только при ошибке сети
          userPosts[postIndex] = currentPost;
          if (globalIndex !== -1) allPosts[globalIndex] = currentPost;
          updatePostInDOM(postId, currentPost);
        }
      });
    }
  };
  render();
}
