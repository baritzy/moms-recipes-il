/**
 * main.js — המתכונים של אמא
 * מושך מתכונים מ-Google Sheets ובונה את הדפים אוטומטית
 * הוספת מתכון = הוספת שורה בטבלה. בלי deploy.
 */

var SHEET_ID = '1nvI9SPpu3dRahANevfX7OjhY_nXrqr8sL2trYTZsAiE';

// ==========================================
// טעינת נתונים מ-Google Sheets (JSONP)
// ==========================================

function fetchRecipes(callback) {
    // שם הפונקציה שגוגל יקרא לה עם הנתונים
    var callbackName = '_recipesCallback';

    window[callbackName] = function (response) {
        var recipes = [];
        var rows = response.table.rows;

        for (var r = 0; r < rows.length; r++) {
            var cells = rows[r].c;
            var recipe = {};
            // עמודות: A=id, B=emoji, C=שם, D=קטגוריה, E=זמן, F=סוג, G=מצרכים, H=הכנה
            recipe.id = (cells[0] && cells[0].v) || '';
            recipe.emoji = (cells[1] && cells[1].v) || '';
            recipe.name = (cells[2] && cells[2].v) || '';
            recipe.category = (cells[3] && cells[3].v) || '';
            recipe.time = (cells[4] && cells[4].v) || '';
            recipe.dietary = (cells[5] && cells[5].v) || '';
            recipe.ingredients = (cells[6] && cells[6].v) || '';
            recipe.steps = (cells[7] && cells[7].v) || '';

            // מדלגים על שורות ריקות
            if (recipe.id && recipe.name) {
                recipes.push(recipe);
            }
        }

        callback(recipes);

        // ניקוי
        delete window[callbackName];
        document.body.removeChild(script);
    };

    // הזרקת script tag — עוקף CORS
    var script = document.createElement('script');
    script.src = 'https://docs.google.com/spreadsheets/d/' + SHEET_ID +
        '/gviz/tq?tqx=responseHandler:' + callbackName + '&headers=1';
    document.body.appendChild(script);
}

// ==========================================
// הזרקת Header ו-Footer
// ==========================================

function injectHeaderFooter() {
    var siteHeader = document.getElementById('site-header');
    if (siteHeader) {
        siteHeader.className = 'site-header';
        siteHeader.innerHTML =
            '<span class="site-header__emoji">🍲</span>' +
            '<h1 class="site-header__title">המתכונים של אמא</h1>' +
            '<p class="site-header__subtitle">כי אף אחד לא מבשל כמו אמא</p>';
    }

    var siteFooter = document.getElementById('site-footer');
    if (siteFooter) {
        siteFooter.className = 'site-footer';
        siteFooter.innerHTML =
            '<p>המתכונים של אמא <span class="site-footer__heart">♥</span> נאסף באהבה</p>';
    }
}

// ==========================================
// בניית דף ראשי — גריד כרטיסיות
// ==========================================

function buildIndexPage(recipes) {
    var grid = document.getElementById('recipe-grid');
    if (!grid) return;

    // מונה
    var countEl = document.getElementById('recipe-count-number');
    if (countEl) countEl.textContent = recipes.length;

    // יצירת כרטיסיות
    grid.innerHTML = '';
    for (var i = 0; i < recipes.length; i++) {
        var r = recipes[i];
        var card = document.createElement('div');
        card.className = 'recipe-card';
        card.setAttribute('data-category', r.category);
        card.style.opacity = '0';
        card.style.transform = 'translateY(20px)';
        card.style.transition = 'opacity 0.5s ease, transform 0.5s ease';

        card.innerHTML =
            '<a href="recipe.html?id=' + encodeURIComponent(r.id) + '" class="recipe-card__link">' +
                '<div class="recipe-card__emoji-wrap">' +
                    '<span class="recipe-card__emoji">' + r.emoji + '</span>' +
                '</div>' +
                '<div class="recipe-card__body">' +
                    '<h2 class="recipe-card__title">' + r.name + '</h2>' +
                    '<span class="recipe-card__tag">' + r.category + '</span>' +
                '</div>' +
            '</a>';

        grid.appendChild(card);

        // אנימציית כניסה
        (function (el, delay) {
            setTimeout(function () {
                el.style.opacity = '1';
                el.style.transform = 'translateY(0)';
            }, delay);
        })(card, 200 + i * 150);
    }

    // סינון קטגוריות
    setupFiltering(recipes);
}

// ==========================================
// סינון לפי קטגוריה
// ==========================================

function setupFiltering(recipes) {
    var filterButtons = document.querySelectorAll('.category-bar__btn');
    var grid = document.getElementById('recipe-grid');
    if (!filterButtons.length || !grid) return;

    filterButtons.forEach(function (btn) {
        btn.addEventListener('click', function () {
            var category = this.getAttribute('data-category');

            filterButtons.forEach(function (b) { b.classList.remove('active'); });
            this.classList.add('active');

            var cards = grid.querySelectorAll('.recipe-card');
            cards.forEach(function (card) {
                card.style.opacity = '0';
                card.style.transform = 'translateY(10px)';
            });

            setTimeout(function () {
                var visibleCount = 0;
                cards.forEach(function (card) {
                    var cat = card.getAttribute('data-category');
                    if (category === 'הכל' || cat === category) {
                        card.style.display = '';
                        visibleCount++;
                    } else {
                        card.style.display = 'none';
                    }
                });

                // empty state
                var emptyState = document.getElementById('empty-state');
                if (emptyState) {
                    emptyState.style.display = visibleCount === 0 ? 'block' : 'none';
                }

                // אנימציה
                var visible = grid.querySelectorAll('.recipe-card:not([style*="display: none"])');
                visible.forEach(function (card, idx) {
                    setTimeout(function () {
                        card.style.opacity = '1';
                        card.style.transform = 'translateY(0)';
                    }, idx * 80);
                });

                // עדכון מונה
                var countEl = document.getElementById('recipe-count-number');
                if (countEl) countEl.textContent = visibleCount;
            }, 300);
        });
    });
}

// ==========================================
// בניית דף מתכון בודד
// ==========================================

function buildRecipePage(recipes) {
    var container = document.getElementById('recipe-content');
    if (!container) return;

    // קריאת ה-id מה-URL
    var params = new URLSearchParams(window.location.search);
    var recipeId = params.get('id');

    // חיפוש המתכון
    var recipe = null;
    for (var i = 0; i < recipes.length; i++) {
        if (recipes[i].id === recipeId) {
            recipe = recipes[i];
            break;
        }
    }

    if (!recipe) {
        container.innerHTML = '<p class="empty-state">המתכון לא נמצא</p>';
        return;
    }

    // עדכון כותרת הדף
    document.title = recipe.name + ' | המתכונים של אמא';

    // בניית מצרכים
    var ingredients = recipe.ingredients.split('|');
    var ingredientsHtml = '';
    for (var i = 0; i < ingredients.length; i++) {
        var ing = ingredients[i].trim();
        if (ing) {
            ingredientsHtml += '<div class="ingredient-item">' + ing + '</div>';
        }
    }

    // בניית שלבים
    var steps = recipe.steps.split('|');
    var stepsHtml = '';
    for (var i = 0; i < steps.length; i++) {
        var step = steps[i].trim();
        if (step) {
            stepsHtml +=
                '<div class="step-item">' +
                    '<div class="step-item__number">' + (i + 1) + '</div>' +
                    '<div class="step-item__text">' + step + '</div>' +
                '</div>';
        }
    }

    container.innerHTML =
        '<article class="recipe-page__card">' +
            '<div class="recipe-header">' +
                '<span class="recipe-header__emoji">' + recipe.emoji + '</span>' +
                '<h1 class="recipe-header__title">' + recipe.name + '</h1>' +
                '<div class="recipe-header__meta">' +
                    '<span class="meta-tag meta-tag--time">⏱ ' + recipe.time + '</span>' +
                    '<span class="meta-tag meta-tag--category">🥣 ' + recipe.category + '</span>' +
                    '<span class="meta-tag meta-tag--dietary">' + recipe.dietary + '</span>' +
                '</div>' +
            '</div>' +
            '<div class="ingredients-section">' +
                '<h2 class="recipe-section__title">🧾 מצרכים</h2>' +
                '<div class="ingredients-grid">' + ingredientsHtml + '</div>' +
            '</div>' +
            '<div class="steps-section">' +
                '<h2 class="recipe-section__title">👩‍🍳 הכנה</h2>' +
                '<div class="steps-list">' + stepsHtml + '</div>' +
            '</div>' +
        '</article>';
}

// ==========================================
// הפעלה
// ==========================================

document.addEventListener('DOMContentLoaded', function () {
    injectHeaderFooter();

    fetchRecipes(function (recipes) {
        // דף ראשי
        if (document.getElementById('recipe-grid')) {
            buildIndexPage(recipes);
        }
        // דף מתכון
        if (document.getElementById('recipe-content')) {
            buildRecipePage(recipes);
        }
    });
});
