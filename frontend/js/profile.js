const API = {
    users: "http://127.0.0.1:5002",
    posts: "http://127.0.0.1:5003"
};

const token = localStorage.getItem("token");
let user = {};

try {
    user = JSON.parse(localStorage.getItem("user") || "{}");
} catch {
    user = {};
}

if (!token || !user.id) {
    window.location.href = "./login.html";
} else {
    initializeProfile();
}

function authHeaders(extra = {}) {
    const value = token.startsWith("Bearer ") ? token : \`Bearer \${token}\`;
    return { ...extra, Authorization: value };
}

async function readResponse(response) {
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data.message || \`Ошибка запроса: HTTP \${response.status}\`);
    }
    return data;
}

function showError(error) {
    console.error(error);
    alert(error.message || "Не удалось выполнить операцию");
}

function initializeProfile() {
    const byId = (id) => document.getElementById(id);
    const postsContainer = byId("postsContainer");
    const avatarImage = byId("avatarImage");

    byId("username").textContent = user.username || "Пользователь";
    byId("email").textContent = user.email || "";

    byId("logoutBtn").addEventListener("click", () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.href = "./login.html";
    });

    async function loadProfile() {
        try {
            const response = await fetch(\`\${API.users}/users/me\`, {
                headers: authHeaders()
            });
            const profile = await readResponse(response);

            byId("username").textContent = profile.username || user.username || "Пользователь";
            byId("email").textContent = user.email || "";
            byId("bioText").textContent = profile.bio || "Нет описания";
            byId("bioInput").value = profile.bio || "";
            byId("newUsername").value = profile.username || "";

            user = { ...user, id: profile.id, username: profile.username };
            localStorage.setItem("user", JSON.stringify(user));

            if (profile.avatar) {
                avatarImage.src = \`\${API.users}\${profile.avatar}?t=\${Date.now()}\`;
            } else {
                avatarImage.src = "https://placehold.co/150";
            }
        } catch (error) {
            showError(error);
        }
    }

    async function loadComments(post, container) {
        try {
            const response = await fetch(\`\${API.posts}/posts/\${post.id}/comments\`);
            const comments = await readResponse(response);
            container.replaceChildren();

            comments.forEach((comment) => {
                const item = document.createElement("div");
                item.className = "bg-gray-100 rounded-lg p-3 flex justify-between gap-3";

                const text = document.createElement("p");
                text.className = "text-gray-700 break-words";
                text.textContent = comment.content;

                const author = document.createElement("span");
                author.className = "block text-xs text-gray-500 mb-1";
                author.textContent = \`Пользователь #\${comment.user_id}\`;

                const textBlock = document.createElement("div");
                textBlock.append(author, text);
                item.appendChild(textBlock);

                if (Number(comment.user_id) === Number(user.id)) {
                    const remove = document.createElement("button");
                    remove.type = "button";
                    remove.className = "text-red-500";
                    remove.textContent = "Удалить";
                    remove.addEventListener("click", async () => {
                        if (!confirm("Удалить комментарий?")) return;
                        try {
                            const result = await fetch(\`\${API.posts}/comments/\${comment.id}\`, {
                                method: "DELETE",
                                headers: authHeaders()
                            });
                            await readResponse(result);
                            await loadComments(post, container);
                        } catch (error) {
                            showError(error);
                        }
                    });
                    item.appendChild(remove);
                }

                container.appendChild(item);
            });
        } catch (error) {
            console.error("Не удалось загрузить комментарии:", error);
            container.textContent = "Не удалось загрузить комментарии";
        }
    }

    async function loadPosts() {
        try {
            const response = await fetch(\`\${API.posts}/posts\`);
            const posts = await readResponse(response);
            postsContainer.replaceChildren();

            if (!Array.isArray(posts) || posts.length === 0) {
                postsContainer.textContent = "Публикаций пока нет.";
                return;
            }

            posts.forEach((post) => {
                const card = document.createElement("article");
                card.className = "bg-white rounded-2xl shadow p-6";

                const heading = document.createElement("h3");
                heading.className = "font-bold text-lg mb-2";
                heading.textContent = \`Пользователь #\${post.user_id}\`;

                const content = document.createElement("p");
                content.className = "text-gray-700 whitespace-pre-wrap break-words";
                content.textContent = post.content || "";

                const actions = document.createElement("div");
                actions.className = "flex gap-4 mt-4 items-center";

                const like = document.createElement("button");
                like.type = "button";
                like.className = "likeBtn text-red-500";
                like.textContent = \`❤ \${post.likes_count ?? 0}\`;
                like.addEventListener("click", async () => {
                    try {
                        const result = await fetch(\`\${API.posts}/posts/\${post.id}/like\`, {
                            method: "POST",
                            headers: authHeaders()
                        });
                        await readResponse(result);
                        await loadPosts();
                    } catch (error) {
                        showError(error);
                    }
                });
                actions.appendChild(like);

                if (Number(post.user_id) === Number(user.id)) {
                    const removePost = document.createElement("button");
                    removePost.type = "button";
                    removePost.className = "text-red-600";
                    removePost.textContent = "Удалить публикацию";
                    removePost.addEventListener("click", async () => {
                        if (!confirm("Удалить публикацию?")) return;
                        try {
                            const result = await fetch(\`\${API.posts}/posts/\${post.id}\`, {
                                method: "DELETE",
                                headers: authHeaders()
                            });
                            await readResponse(result);
                            await loadPosts();
                        } catch (error) {
                            showError(error);
                        }
                    });
                    actions.appendChild(removePost);
                }

                const comments = document.createElement("div");
                comments.className = "commentsContainer mt-4 space-y-2";

                const commentInput = document.createElement("input");
                commentInput.type = "text";
                commentInput.maxLength = 2000;
                commentInput.placeholder = "Комментарий...";
                commentInput.className = "border rounded p-2 w-full mt-3";

                const commentButton = document.createElement("button");
                commentButton.type = "button";
                commentButton.className = "bg-blue-500 text-white px-3 py-2 rounded mt-2";
                commentButton.textContent = "Отправить";
                commentButton.addEventListener("click", async () => {
                    const value = commentInput.value.trim();
                    if (!value) return;
                    try {
                        const result = await fetch(\`\${API.posts}/posts/\${post.id}/comments\`, {
                            method: "POST",
                            headers: authHeaders({ "Content-Type": "application/json" }),
                            body: JSON.stringify({ content: value })
                        });
                        await readResponse(result);
                        commentInput.value = "";
                        await loadComments(post, comments);
                    } catch (error) {
                        showError(error);
                    }
                });

                const date = document.createElement("p");
                date.className = "text-gray-400 text-sm mt-4";
                date.textContent = post.created_at
                    ? new Date(post.created_at).toLocaleString()
                    : "";

                card.append(heading, content, actions, comments, commentInput, commentButton, date);
                postsContainer.appendChild(card);
                loadComments(post, comments);
            });
        } catch (error) {
            console.error("Не удалось загрузить публикации:", error);
            postsContainer.textContent = error.message || "Не удалось загрузить публикации";
        }
    }

    byId("createPostBtn").addEventListener("click", async () => {
        const input = byId("postContent");
        const content = input.value.trim();
        if (!content) {
            alert("Введите текст публикации");
            return;
        }

        try {
            const response = await fetch(\`\${API.posts}/posts\`, {
                method: "POST",
                headers: authHeaders({ "Content-Type": "application/json" }),
                body: JSON.stringify({ content })
            });
            await readResponse(response);
            input.value = "";
            await loadPosts();
        } catch (error) {
            showError(error);
        }
    });

    byId("avatarInput").addEventListener("change", async (event) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const formData = new FormData();
        formData.append("avatar", file);

        try {
            const response = await fetch(\`\${API.users}/users/avatar\`, {
                method: "POST",
                headers: authHeaders(),
                body: formData
            });
            const data = await readResponse(response);
            avatarImage.src = \`\${API.users}\${data.avatar}?t=\${Date.now()}\`;
            alert("Аватар успешно обновлён");
        } catch (error) {
            showError(error);
        } finally {
            event.target.value = "";
        }
    });

    byId("saveBioBtn").addEventListener("click", async () => {
        const bio = byId("bioInput").value;
        try {
            const response = await fetch(\`\${API.users}/users/profile\`, {
                method: "PUT",
                headers: authHeaders({ "Content-Type": "application/json" }),
                body: JSON.stringify({ bio })
            });
            const profile = await readResponse(response);
            byId("bioText").textContent = profile.bio || "Нет описания";
            byId("bioInput").value = profile.bio || "";
            alert("Описание профиля сохранено");
        } catch (error) {
            showError(error);
        }
    });

    byId("changeUsernameBtn").addEventListener("click", async () => {
        const username = byId("newUsername").value.trim();
        if (!username) {
            alert("Введите новое имя пользователя");
            return;
        }

        try {
            const response = await fetch(\`\${API.users}/users/profile\`, {
                method: "PUT",
                headers: authHeaders({ "Content-Type": "application/json" }),
                body: JSON.stringify({ username })
            });
            const profile = await readResponse(response);

            byId("username").textContent = profile.username;
            byId("newUsername").value = profile.username;
            user = { ...user, username: profile.username };
            localStorage.setItem("user", JSON.stringify(user));
            alert("Имя пользователя изменено");
        } catch (error) {
            showError(error);
        }
    });

    byId("searchBtn").addEventListener("click", async () => {
        const query = byId("searchInput").value.trim();
        if (!query) return;

        const results = byId("searchResults");
        try {
            const response = await fetch(
                \`\${API.users}/users/search?q=\${encodeURIComponent(query)}\`
            );
            const users = await readResponse(response);
            results.classList.remove("hidden");
            results.replaceChildren();

            const title = document.createElement("h3");
            title.className = "text-xl font-bold mb-4";
            title.textContent = "Результаты поиска";
            results.appendChild(title);

            users.forEach((foundUser) => {
                const row = document.createElement("div");
                row.className = "border-b py-4 flex justify-between items-center gap-3";

                const details = document.createElement("div");
                const name = document.createElement("button");
                name.type = "button";
                name.className = "font-bold cursor-pointer text-blue-500";
                name.textContent = foundUser.username;
                name.addEventListener("click", () => {
                    window.location.href = \`user.html?id=\${foundUser.id}\`;
                });

                const bio = document.createElement("p");
                bio.className = "text-gray-500";
                bio.textContent = foundUser.bio || "";
                details.append(name, bio);

                const follow = document.createElement("button");
                follow.type = "button";
                follow.className = "bg-green-500 text-white px-4 py-2 rounded";
                follow.textContent = "Подписаться";
                follow.addEventListener("click", async () => {
                    try {
                        const result = await fetch(\`\${API.users}/users/\${foundUser.id}/follow\`, {
                            method: "POST",
                            headers: authHeaders()
                        });
                        await readResponse(result);
                        follow.textContent = "Подписка оформлена";
                        follow.disabled = true;
                    } catch (error) {
                        showError(error);
                    }
                });

                row.append(details, follow);
                results.appendChild(row);
            });

            if (users.length === 0) {
                const empty = document.createElement("p");
                empty.textContent = "Пользователи не найдены";
                results.appendChild(empty);
            }
        } catch (error) {
            showError(error);
        }
    });

    loadProfile();
    loadPosts();
}
