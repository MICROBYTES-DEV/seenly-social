const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, 'src', 'components', 'PostCaption.jsx');
let content = fs.readFileSync(file, 'utf8');

// Inject import
if (!content.includes('renderTextWithTags')) {
    content = content.replace(
        "import React, { useState, useRef, useEffect } from 'react';",
        "import React, { useState, useRef, useEffect } from 'react';\nimport { renderTextWithTags } from '../utils/textParser';"
    );
}

// Modify PostCaption signature to accept onHashtagClick and onMentionClick
if (!content.includes('onHashtagClick')) {
    content = content.replace(
        "const PostCaption = ({ content }) => {",
        "const PostCaption = ({ content, onHashtagClick, onMentionClick }) => {"
    );
}

// Replace renderContentWithLinks with renderTextWithTags
if (content.includes('renderContentWithLinks(')) {
    // We just replace the call in the JSX
    content = content.replace(
        "{renderContentWithLinks(content)}",
        "{renderTextWithTags(content, onHashtagClick, onMentionClick)}"
    );
}

fs.writeFileSync(file, content, 'utf8');
console.log("Updated PostCaption.jsx to use Centralized Text Parser.");
