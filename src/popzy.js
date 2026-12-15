Popzy.elements = [];

function Popzy(options = {}) {
    if (!options.content && !options.templateId) {
        console.error("You must provide one of 'content' or 'templateId'.");
        return;
    }
    if (options.content && options.templateId) {
        options.templateId = null;
        console.warn(
            "Both 'content' and 'templateId' are specified. 'content' will take precedence, and 'templateId' will be ignored.",
        );
    }

    if (options.templateId) {
        this.template = document.querySelector(`#${options.templateId}`);
        if (!this.template) {
            return console.error(`#${options.templateId} does not exist!`);
        }
    }

    this.opt = Object.assign(
        {
            // templateId,
            content: "",
            closeMethods: ["button", "overlay", "escape"],
            destroyOnClose: true,
            cssClass: [],
            hasFooter: false,
            enableScrollLock: true,
            scrollLockTarget: () => document.body,
            // onOpen,
            // onClose,
        },
        options,
    );

    const { closeMethods } = this.opt;
    this._allowButtonClose = closeMethods.includes("button");
    this._allowBackdropClose = closeMethods.includes("overlay");
    this._allowEscapeClose = closeMethods.includes("escape");

    this._footerButtons = [];
    this._handleEscapeEvent = this._handleEscapeEvent.bind(this);
}
Popzy.prototype._createButton = function (content, cssClassString, onClick) {
    const btn = document.createElement("button");
    btn.innerHTML = content;
    btn.className = cssClassString;
    btn.onclick = onClick;

    return btn;
};

Popzy.prototype._build = function () {
    // Create modal elements
    this._backdrop = document.createElement("div");
    this._backdrop.className = "popzy__backdrop";

    // Add custom CSS
    this.opt.cssClass.forEach((className) => {
        if (typeof className === "string") {
            this._backdrop.classList.add(className);
        }
    });

    const container = document.createElement("div");
    container.className = "popzy__container";

    // Close event - btn
    if (this._allowButtonClose) {
        const closeBtn = this._createButton("&times;", "popzy__close", () =>
            this.close(),
        );
        container.append(closeBtn);
    }

    this._modalContent = document.createElement("div");
    this._modalContent.className = "popzy__content";

    if (this.opt.content) {
        this._modalContent.append(this.opt.content);
    } else {
        // Clone node from HTML template
        const templateContent = this.template.content.cloneNode(true);
        this._modalContent.append(templateContent);
    }
    container.append(this._modalContent);

    // Add footer
    if (this.opt.hasFooter) {
        this._modalFooter = document.createElement("div");
        this._modalFooter.className = "popzy__footer";

        this._renderFooterContent();
        this._renderFooterButton();
        container.append(this._modalFooter);
    }

    // Add to DOM
    this._backdrop.append(container);
    document.body.append(this._backdrop);
};

Popzy.prototype.setContent = function (content) {
    this._modalContent.innerHTML = content;
};

// *****FOOTER*****
Popzy.prototype.setFooterContent = function (html) {
    this._footerContent = html;
    this._renderFooterContent();
};

Popzy.prototype._renderFooterContent = function () {
    if (this._modalFooter && this._footerContent) {
        this._modalFooter.innerHTML = this._footerContent;
    }
};

// ***Footer btn***
Popzy.prototype.addFooterButton = function (content, cssClassString, onClick) {
    if (!this.opt.hasFooter) return;
    const btn = this._createButton(content, cssClassString, onClick);
    this._footerButtons.push(btn);

    if (this._modalFooter) {
        this._modalFooter.append(btn);
    }
};

Popzy.prototype._renderFooterButton = function () {
    if (this._modalFooter) {
        this._footerButtons.forEach((btn) => {
            this._modalFooter.append(btn);
        });
    }
};

//
Popzy.prototype._onTransitionEnd = function (callback) {
    this._backdrop.ontransitionend = (e) => {
        if (e.propertyName !== "transform") return;
        if (typeof callback === "function") callback();
    };
};

// Open modal
Popzy.prototype.open = function () {
    if (!Popzy.elements.includes(this)) {
        Popzy.elements.push(this);
    }

    if (!this._backdrop) {
        this._build();
    }

    // For open modal effect
    setTimeout(() => {
        this._backdrop.classList.add("popzy--show");
    }, 0);

    // Disable scrolling under modal
    if (this.opt.enableScrollLock) {
        const target = this.opt.scrollLockTarget();
        if (this._hasScrollBar(target)) {
            target.classList.add("popzy--no-scrolling");

            const targetPadRight = parseInt(
                getComputedStyle(target).paddingRight,
            );
            target.style.paddingRight =
                this._getScrollbarWidth() + targetPadRight + "px";
        }
    }

    this._onTransitionEnd(this.opt.onOpen);

    // Close event - backdrop
    if (this._allowBackdropClose) {
        this._backdrop.onclick = (e) => {
            if (e.target === this._backdrop) {
                this.close();
            }
        };
    }

    // Close event - Escape
    if (this._allowEscapeClose) {
        document.addEventListener("keydown", this._handleEscapeEvent);
    }

    return this._backdrop;
};

Popzy.prototype._handleEscapeEvent = function (e) {
    const lastModal = Popzy.elements[Popzy.elements.length - 1];
    console.log(this);

    if (e.key === "Escape" && this === lastModal) {
        this.close();
    }
};

// Close modal
Popzy.prototype.close = function (destroy = this.opt.destroyOnClose) {
    this._backdrop.classList.remove("popzy--show");
    Popzy.elements.pop();

    if (this._allowEscapeClose) {
        document.removeEventListener("keydown", this._handleEscapeEvent);
    }

    // Reset + onClose() after effects
    this._onTransitionEnd(() => {
        if (this._backdrop && destroy) {
            this._backdrop.remove();

            this._backdrop = null;
            this._modalFooter = null;
        }

        // Enable scrolling
        if (!Popzy.elements.length && this.opt.enableScrollLock) {
            const target = this.opt.scrollLockTarget();

            if (this._hasScrollBar(target)) {
                target.classList.remove("popzy--no-scrolling");
                target.style.paddingRight = "";
            }
        }

        if (typeof this.opt.onClose === "function") this.opt.onClose();
    });
};

Popzy.prototype.destroy = function () {
    this.close(true);
};

Popzy.prototype._getScrollbarWidth = function () {
    if (this._scrollbarWidth) return this._scrollbarWidth;

    const div = document.createElement("div");
    Object.assign(div.style, {
        overflow: "scroll",
        position: "absolute",
        top: "-9999px",
    });

    document.body.appendChild(div);
    this._scrollbarWidth = div.offsetWidth - div.clientWidth;
    document.body.removeChild(div);

    return this._scrollbarWidth;
};

Popzy.prototype._hasScrollBar = function (target) {
    if ([document.body, document.documentElement].includes(target)) {
        return (
            document.body.scrollHeight > document.body.clientHeight ||
            document.documentElement.scrollHeight >
                document.documentElement.clientHeight
        );
    }
    return target.scrollHeight > target.clientHeight;
};

// Khoảng trắng ở header khi open Modal
