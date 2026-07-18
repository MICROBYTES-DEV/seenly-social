import React from 'react';
import EmojiPicker, { EmojiStyle, Theme } from 'emoji-picker-react';

/**
 * GlobalEmojiPicker Component
 * A centralized, high-quality (4K/Apple style) emoji picker that can be used anywhere in the app.
 * It uses native Unicode characters under the hood so they are fully copy-pasteable across platforms,
 * while displaying them as modern, high-res images inside the picker UI.
 */
export default function GlobalEmojiPicker({ onEmojiClick, theme = 'light' }) {
  return (
    <div className="shadow-2xl rounded-2xl overflow-hidden border border-gray-100 animate-in fade-in zoom-in-95 duration-200">
      <EmojiPicker
        onEmojiClick={(emojiData, event) => {
          // Pass the native Unicode emoji back to the parent
          if (onEmojiClick) {
            onEmojiClick(emojiData.emoji);
          }
        }}
        autoFocusSearch={false}
        theme={theme === 'dark' ? Theme.DARK : Theme.LIGHT}
        emojiStyle={EmojiStyle.NATIVE} // Fast loading, native system emojis
        lazyLoadEmojis={true}
        searchPlaceHolder="Search emojis..."
        width="100%"
        height={350}
      />
    </div>
  );
}
