import { USER_POSTS_PAGE } from "../routes.js";
import { renderHeaderComponent } from "./header-component.js";
import { goToPage } from "../index.js";
import { getPosts, toggleLike } from "../api.js";

function getToken() {
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  if (user.token) {
    return `Bearer ${user.token}`;
  }
  return undefined;
}

function escapeHtml(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function renderPostsPageComponent({ appEl }) {
  appEl.innerHTML = `
    <div class="page-container">
      <div class="header-container"></div>
      <div style="text-align: center; padding: 40px;">Загрузка постов...</div>
    </div>
  `;
  
  renderHeaderComponent({
    element: document.querySelector(".header-container"),
  });

  try {
    const token = getToken();
    let posts = await getPosts({ token });
    console.log("Посты загружены:", posts.length);

    const updatePostInDOM = (postId, updatedPost) => {
      const postElement = document.querySelector(`.post[data-post-id="${postId}"]`);
      if (postElement) {
        const likeButtonImg = postElement.querySelector('.like-button img');
        const likesCountSpan = postElement.querySelector('.post-likes-text strong');
        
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
      const postsHtml = posts.map(post => {
        const isLiked = post.isLiked || false;
        const likeImageSrc = isLiked 
          ? "./assets/images/like-active.svg" 
          : "./assets/images/like-not-active.svg";
        const likesCount = post.likes?.length || 0;
        const date = new Date(post.createdAt);
        const dateStr = date.toLocaleString();
        const avatarUrl = post.user.avatarUrl || 'https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y';
        const imageUrl = post.imageUrl || 'https://via.placeholder.com/300';
        
        return `
          <li class="post" data-post-id="${post.id}">
            <div class="post-header" data-user-id="${post.user.id}">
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
      }).join("");

      appEl.innerHTML = `
        <div class="page-container">
          <div class="header-container"></div>
          <ul class="posts">${postsHtml}</ul>
        </div>
      `;

      renderHeaderComponent({ element: document.querySelector(".header-container") });

      // Лайки (исправлено: используем posts, а не userPosts)
      for (let likeButton of document.querySelectorAll(".like-button")) {
        likeButton.addEventListener("click", async (event) => {
          event.stopPropagation();
          const postId = likeButton.dataset.postId;
          const postIndex = posts.findIndex((p) => p.id === postId);
          if (postIndex === -1) return;

          const currentPost = posts[postIndex];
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
          posts[postIndex] = updatedPost;
          updatePostInDOM(postId, updatedPost);

          // Отправляем на сервер
          try {
            await toggleLike({ token: getToken(), postId });
            console.log("Запрос на сервер отправлен");
          } catch (error) {
            console.error("Ошибка лайка:", error);
            // Откат при ошибке
            posts[postIndex] = currentPost;
            updatePostInDOM(postId, currentPost);
          }
        });
      }

      // Переход на страницу пользователя
      for (let userEl of document.querySelectorAll(".post-header")) {
        userEl.addEventListener("click", (e) => {
          if (e.target.closest('.like-button')) return;
          
          const userId = userEl.dataset.userId;
          const userName = userEl.querySelector('.post-header__user-name')?.textContent || "Пользователь";
          
          console.log("Клик по имени:", { userId, userName });
          
          if (userId) {
            goToPage(USER_POSTS_PAGE, {
              userId: userId,
              userName: userName,
            });
          } else {
            console.error("userId не найден!");
          }
        });
      }
    };

    render();
    
  } catch (error) {
    console.error("Ошибка:", error);
    appEl.innerHTML = `
      <div class="page-container">
        <div class="header-container"></div>
        <div style="text-align: center; padding: 40px; color: red;">Ошибка загрузки постов</div>
      </div>
    `;
    renderHeaderComponent({ element: document.querySelector(".header-container") });
  }
}