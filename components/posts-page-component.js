import { USER_POSTS_PAGE } from "../routes.js";
import { renderHeaderComponent } from "./header-component.js";
import { goToPage } from "../index.js";
import { getPosts } from "../helpers/api.js";

// Функция для получения токена
function getToken() {
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  return user.token;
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
  // Показываем загрузку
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
    const posts = await getPosts({ token });
    console.log("Актуальный список постов:", posts);

    const postsHtml = posts.map(post => {
      const isLiked = post.isLiked || false;
      const likeImageSrc = isLiked 
        ? "./assets/images/like-active.svg" 
        : "./assets/images/like-not-active.svg";
      
      const likesCount = post.likes?.length || 0;
      
      const date = new Date(post.createdAt);
      const dateStr = date.toLocaleString();
      
      return `
        <li class="post" data-post-id="${post.id}">
          <div class="post-header" data-user-id="${post.user.id}">
            <img src="${escapeHtml(post.user.avatarUrl) || 'https://via.placeholder.com/40'}" class="post-header__user-image">
            <p class="post-header__user-name">${escapeHtml(post.user.name)}</p>
          </div>
          <div class="post-image-container">
            <img class="post-image" src="${escapeHtml(post.imageUrl)}">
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

    const appHtml = `
      <div class="page-container">
        <div class="header-container"></div>
        <ul class="posts">
          ${postsHtml}
        </ul>
      </div>
    `;

    appEl.innerHTML = appHtml;

    renderHeaderComponent({
      element: document.querySelector(".header-container"),
    });

    for (let userEl of document.querySelectorAll(".post-header")) {
      userEl.addEventListener("click", () => {
        goToPage(USER_POSTS_PAGE, {
          userId: userEl.dataset.userId,
        });
      });
    }
    
  } catch (error) {
    console.error("Ошибка загрузки постов:", error);
    appEl.innerHTML = `
      <div class="page-container">
        <div class="header-container"></div>
        <div style="text-align: center; padding: 40px; color: red;">Ошибка загрузки постов. ${error.message}</div>
      </div>
    `;
    renderHeaderComponent({
      element: document.querySelector(".header-container"),
    });
  }
}