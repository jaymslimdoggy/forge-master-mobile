
import { UserProfile } from '../types';

// Mocking the TDS SDK interface for development
// In a real app, you would import the TDS SDK package or use window.TDS
// Example: import * as TDS from 'taptap-sdk-web';

const MOCK_DELAY = 800;

export const TapTapService = {
    init: () => {
        console.log("TapTap SDK Initialized (Mock)");
        // Real implementation:
        // TDS.init({
        //     clientId: 'YOUR_CLIENT_ID',
        //     authorization: { ... }
        // });
    },

    login: async (): Promise<UserProfile> => {
        return new Promise((resolve) => {
            console.log("Attempting TapTap Login...");
            setTimeout(() => {
                // Return mock user data
                resolve({
                    isLoggedIn: true,
                    nickname: "TapTap 冒险者",
                    avatar: "https://img2.tapimg.com/bbcode/images/e45097f4fa5e2060155b0a233b827e6e.png", // Generic TapTap avatar
                    tapId: "12345678"
                });
            }, MOCK_DELAY);
        });
    },

    logout: async (): Promise<void> => {
        console.log("TapTap Logout");
        // TDS.User.logout();
        return Promise.resolve();
    }
};
