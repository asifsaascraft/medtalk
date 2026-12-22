// import express from "express";
// import swaggerUi from "swagger-ui-express";

// import swaggerSpec from "../docs/swagger.js";

// const router = express.Router();

// router.use(
//   "/",
//   swaggerUi.serve,
//   swaggerUi.setup(swaggerSpec, {
//     explorer: true,

//     customSiteTitle: "MedTalk API Documentation",

//     swaggerOptions: {
//       persistAuthorization: true,
//     },
//   }),
// );

// export default router;




import express from "express";
import swaggerUi from "swagger-ui-express";

import swaggerSpec from "../docs/swagger.js";

const router = express.Router();

//==================================================
// JavaScript to identify slug-based API endpoints
//==================================================

router.get("/swagger-custom.js", (req, res) => {
  res.type("application/javascript");
  res.set("Cache-Control", "no-store");

  res.send(`
    (() => {
      const highlightSlugApis = () => {
        document
          .querySelectorAll(".swagger-ui .opblock")
          .forEach((operation) => {
            const pathElement = operation.querySelector(
              ".opblock-summary-path"
            );

            if (!pathElement) return;

            const endpointPath = pathElement.textContent.trim();

            if (endpointPath.includes("/slug/")) {
              operation.classList.add("slug-api-highlight");
            }
          });
      };

      const observer = new MutationObserver(highlightSlugApis);

      observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
      });

      highlightSlugApis();
    })();
  `);
});

//==================================================
// Swagger UI
//==================================================

router.use(
  "/",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    explorer: true,

    customSiteTitle: "MedTalk API Documentation",

    // Purple styling for slug-based APIs only.
    customCss: `
      .swagger-ui .opblock.slug-api-highlight {
        background: #f5f0ff !important;
        border: 1px solid #c4b5fd !important;
        border-left: 6px solid #7c3aed !important;
        border-radius: 6px !important;
        box-shadow: none !important;
      }

      .swagger-ui .opblock.slug-api-highlight .opblock-summary {
        border-bottom-color: #ddd6fe !important;
      }

      .swagger-ui .opblock.slug-api-highlight .opblock-summary-path,
      .swagger-ui .opblock.slug-api-highlight .opblock-summary-description {
        color: #5b21b6 !important;
      }

      .swagger-ui .opblock.slug-api-highlight .opblock-body {
        background: #faf7ff !important;
      }

      .swagger-ui .opblock.slug-api-highlight .opblock-section-header {
        background: #eee5ff !important;
      }
    `,

    // Load the custom script from this same Express router.
    customJs: "/api-docs/swagger-custom.js",

    swaggerOptions: {
      persistAuthorization: true,
    },
  }),
);

export default router;
