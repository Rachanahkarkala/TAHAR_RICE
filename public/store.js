
document.documentElement.classList.add("js");

// ==========================================
// SCROLL HEADER & REVEAL ANIMATIONS
// ==========================================

document.addEventListener("DOMContentLoaded", function () {
  var header = document.querySelector(".site-header");

  if (header) {
    var onScroll = function () {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  // Home page: gentle "pop" as each section scrolls into view
  if (document.getElementById("story") && document.querySelector(".collection")) {
    var popTargets = document.querySelectorAll(
      ".collection .container, #story .container, .interlude-photo, .interlude-copy, #faqs .container, .closing h2, .closing .button, .footer-main"
    );
    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!reduceMotion && "IntersectionObserver" in window) {
      popTargets.forEach(function (el, i) {
        // avoid double animation with the older fade-up on nested blocks
        el.removeAttribute("data-reveal");
        el.querySelectorAll("[data-reveal]").forEach(function (n) { n.removeAttribute("data-reveal"); });
        el.classList.add("pop");
        if (el.classList.contains("interlude-photo")) el.classList.add("pop--soft");
        if (el.classList.contains("interlude-copy")) el.style.transitionDelay = ".12s";
        if (el.matches(".closing .button")) el.style.transitionDelay = ".14s";
      });

      var popIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var el = entry.target;
          el.classList.add("is-in");
          popIO.unobserve(el);
          var done = function (e) {
            if (e.propertyName !== "transform") return;
            el.removeEventListener("transitionend", done);
            el.classList.remove("pop", "pop--soft", "is-in");
            el.style.transitionDelay = "";
          };
          el.addEventListener("transitionend", done);
        });
      }, { threshold: 0.08, rootMargin: "0px 0px -8% 0px" });

      popTargets.forEach(function (el) { popIO.observe(el); });
    }
  }

  var items = document.querySelectorAll("[data-reveal]");

  if (!("IntersectionObserver" in window)) {
    items.forEach(function (el) {
      el.classList.add("visible");
    });
    return;
  }

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        io.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.12,
    rootMargin: "0px 0px -6% 0px"
  });

  items.forEach(function (el) {
    io.observe(el);
  });
});


// ==========================================
// MAIN TAHAR STORE
// ==========================================

function createTaharStore() {
  return {
    products: window.TAHAR_PRODUCTS || [],

    menuOpen: false,

    selectedSizes: {},

    // ========================================
    // PRODUCT COMPUTED VALUES
    // ========================================

    get heroProduct() {
      return this.products.find(function (product) {
        return product.id === "premium";
      }) || this.products[0];
    },

    get loopProducts() {
      return this.products.concat(this.products);
    },

    get featuredProducts() {
      var featuredOrder = [
        "traditional",
        "premium",
        "pulav",
        "biryani-special"
      ];
      return featuredOrder
        .map((id) => this.products.find((product) => product.id === id))
        .filter(Boolean);
    },


    // ========================================
    // INITIALIZATION
    // ========================================

    init() {
      this.setDefaultSelections();
    },


    // ========================================
    // DEFAULT PRODUCT SELECTIONS
    // ========================================

    // Pick the first pack size that has a Flipkart listing.
    setDefaultSelections() {
      this.products.forEach((product) => {
        if (!product.sizes || !product.sizes.length) return;

        var listed = product.sizes.find(function (size) {
          return size.flipkart;
        });

        this.selectedSizes[product.id] = (listed || product.sizes[0]).size;
      });
    },


    // ========================================
    // 30 KG PACKS: ORDERED DIRECTLY, NOT ON FLIPKART
    // ========================================

    isBulk(size) {
      return size === "30 kg";
    },

    contactLink(product) {
      return "/contact.html" + (product ? "?rice=" + encodeURIComponent(product.id) : "");
    },

    // A 30 kg click opens the contact page; other sizes are just selected.
    chooseSize(product, size) {
      if (this.isBulk(size)) {
        window.location.href = this.contactLink(product);
        return false;
      }
      this.selectedSizes[product.id] = size;
      return true;
    },


    // ========================================
    // FLIPKART LINK FOR A PACK
    // ========================================

    flipkartLink(product, size) {
      var variant = product && product.sizes && product.sizes.find(function (item) {
        return item.size === size;
      });

      return (variant && variant.flipkart) || null;
    },


    // ========================================
    // FORMAT PRICE
    // ========================================

    money(amount) {
      if (amount === null || amount === undefined || amount === "" || isNaN(Number(amount))) {
        return "";
      }

      return "₹" +
        Number(amount).toLocaleString("en-IN");
    },


    // ========================================
    // SELECTED PRODUCT PRICE
    // ========================================

    priceFor(product) {
      if (
        !product ||
        !Array.isArray(product.sizes) ||
        !product.sizes.length
      ) {
        return 0;
      }

      var selected = product.sizes.find((variant) => {
        return variant.size ===
          this.selectedSizes[product.id];

      }) || product.sizes[0];

      return selected.price;
    },


    // ========================================
    // FIND PRODUCT BY LOCAL ID
    // ========================================

    findProduct(id) {
      return this.products.find(function (product) {
        return product.id === id;
      }) || this.products[0];
    }

  };
}


// ==========================================
// HOMEPAGE STORE
// ==========================================

function taharStore() {
  return createTaharStore();
}


// ==========================================
// SHOP PAGE
// ==========================================

function shopPage() {
  var base = createTaharStore();

  return {
    ...base,

    // Restore reactive getters after object spread.

    get heroProduct() {
      return this.products.find(function (product) {
        return product.id === "premium";
      }) || this.products[0];
    },

    get loopProducts() {
      return this.products.concat(this.products);
    },

    get featuredProducts() {
      return this.products.filter(function (product) {
        return [
          "premium",
          "traditional",
          "everyday",
          "moti-mogra"
        ].includes(product.id);
      });
    },


    // Filters and sorting.

    query: "",
    categoryFilter: "all",
    sizeFilter: "all",
    sort: "featured",

    get filtered() {
      var query = this.query.toLowerCase();

      var list = this.products.filter(function (product) {
        return product.name.toLowerCase().includes(query);
      });

      if (this.categoryFilter !== "all") {
        list = list.filter((product) => {
          return product.id === this.categoryFilter;
        });
      }

      if (this.sizeFilter !== "all") {
        list = list.filter((product) => {
          return product.sizes.some((size) => {
            return size.size === this.sizeFilter;
          });
        });
      }

      var activePrice = (product) => {
        var selected = product.sizes.find((size) => {
          return size.size ===
            this.selectedSizes[product.id];
        }) || product.sizes[0];

        var price = selected ? selected.price : null;
        return price === null || price === undefined ? Infinity : price;
      };

      if (this.sort === "price-low") {
        list = list.slice().sort(
          (a, b) => activePrice(a) - activePrice(b)
        );
      }

      if (this.sort === "price-high") {
        var highPrice = (product) => {
          var price = activePrice(product);
          return price === Infinity ? -Infinity : price;
        };
        list = list.slice().sort(
          (a, b) => highPrice(b) - highPrice(a)
        );
      }

      return list;
    },


    // Pack-size filter.

    applySizeFilter(size) {
      this.sizeFilter = size;

      if (size === "all") {
        this.setDefaultSelections();
        return;
      }

      this.products.forEach((product) => {
        var available = product.sizes.find(function (variant) {
          return variant.size === size;
        });

        if (available) {
          this.selectedSizes[product.id] =
            available.size;
        }
      });
    }

  };
}


// ==========================================
// CONTACT PAGE
// ==========================================

function contactPage() {
  return {
    menuOpen: false,
    rice: null,

    init() {
      var id = new URLSearchParams(window.location.search).get("rice");
      this.rice = (window.TAHAR_PRODUCTS || []).find(function (product) {
        return product.id === id;
      }) || null;
    },

    get mailLink() {
      var subject = "30 kg order" + (this.rice ? ": " + this.rice.name : "");
      return "mailto:customercare@jpsglobalrice.com?subject=" + encodeURIComponent(subject);
    }
  };
}


// ==========================================
// PRODUCT DETAIL PAGE
// ==========================================

function productPage() {
  var base = createTaharStore();

  return {
    ...base,

    // Restore reactive getters after object spread.

    get heroProduct() {
      return this.products.find(function (product) {
        return product.id === "premium";
      }) || this.products[0];
    },

    get loopProducts() {
      return this.products.concat(this.products);
    },

    get featuredProducts() {
      return this.products.filter(function (product) {
        return [
          "premium",
          "traditional",
          "everyday",
          "moti-mogra"
        ].includes(product.id);
      });
    },


    // Product detail state.

    product: null,
    selectedSize: "",

    // Product image gallery state.
    galleryIndex: 0,

    // Pack, cooked rice, then nutrition & cooking info.
    get gallerySlides() {
      var slides = ["Pack image"];
      if (this.product?.galleryImage) slides.push("Cooked rice image");
      if (this.product?.infoImage) slides.push("Nutrition and cooking information");
      return slides;
    },

    infoMissing: false,

    // Lets an image be added later as .png, .jpeg or .jpg.
    tryNextInfoImage(img) {
      var base = this.product.infoImage.replace(/\.(png|jpe?g)$/i, "");
      var tried = Number(img.dataset.tried || 0);
      var extensions = ["png", "jpeg", "jpg"];
      if (tried >= extensions.length) {
        this.infoMissing = true;
        return;
      }
      img.dataset.tried = tried + 1;
      img.src = base + "." + extensions[tried];
    },

    scrollGalleryTo(index) {
      var track = this.$refs.galleryTrack;
      if (!track) return;
      var total = this.gallerySlides.length;
      this.galleryIndex = (index + total) % total;
      track.scrollTo({
        left: track.clientWidth * this.galleryIndex,
        behavior: "smooth"
      });
    },

    manualGallery(direction) {
      this.scrollGalleryTo(this.galleryIndex + direction);
    },

    updateGalleryIndex(event) {
      var track = event?.target;
      if (!track || !track.clientWidth) return;
      this.galleryIndex = Math.round(track.scrollLeft / track.clientWidth);
    },


    get related() {
      return this.products.filter((product) => {
        return product.id !== this.product?.id;
      }).slice(0, 4);
    },

    get selected() {
      return this.product?.sizes.find((size) => {
        return size.size === this.selectedSize;
      }) || this.product?.sizes[0];
    },

    get currentPrice() {
      return this.selected?.price ?? null;
    },


    // Product detail initialization.

    init() {
      this.setDefaultSelections();

      var id = new URLSearchParams(
        window.location.search
      ).get("id");

      this.galleryIndex = 0;
      this.product = this.findProduct(id);
      this.selectedSize = this.selectedSizes[this.product?.id] || "";

      if (this.product) {
        document.title =
          this.product.name + " — Tahar";
      }
    }

  };
}
