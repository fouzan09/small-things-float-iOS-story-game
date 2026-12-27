# Getting Small Things Float onto the UK App Store

Apple's rules below were checked on 27 December 2026. Pages move, so trust App Store Connect if it disagrees.

## What you need
| | |
|---|---|
| Apple Account | In your legal name, with two-factor authentication on. You must be 18 or over. |
| Apple Developer Program | 99 USD a year. You see the price in pounds when you enrol. |
| A Mac with Xcode 26 or later | Xcode 27 is current and needs macOS Tahoe 26.6 or later. No Mac? See the end. |
| An iPhone or iPad | iOS 16 or later. Test on a real one before you submit. |

From April 2027 Apple requires the iOS 27 SDK, so use Xcode 27 if you can.

## 1. Join the Developer Program
1. Go to developer.apple.com/programs/enroll and sign in.
2. Choose **Individual**. Your legal name will show publicly as the seller.
3. Pay with a card in your own name. Someone else's card can trigger a photo ID check.
4. Wait for the confirmation email.

## 2. Put it on your own phone first
1. Unzip the project and open `ios/SmallThingsFloat.xcodeproj`.
2. Xcode > Settings > Accounts: add your Apple Account.
3. Click the blue project icon, then the target, then **Signing & Capabilities**. Tick automatic signing and pick your Team.
4. Change the **Bundle Identifier** from `com.yourname.smallthingsfloat` to something of your own, such as `com.janesmith.smallthingsfloat`. You can't change it after the first upload.
5. Plug in the phone, choose it at the top, press Run. If asked, turn on Settings > Privacy & Security > Developer Mode on the phone.
6. Play the whole story once. Check the sound, the smoothness, and that progress survives closing the app.

## 3. Put two web pages online
Apple requires a privacy policy link and a support link. Both pages are in `site/`.
1. Replace the date and the email address where they say PUT.
2. Host them free, for example with GitHub Pages: make a public repository, upload both files, then Settings > Pages > Deploy from branch.
3. Note the two addresses: `.../index.html` (support) and `.../privacy.html` (privacy).

## 4. Create the app in App Store Connect
1. appstoreconnect.apple.com > Apps > + > **New App**.
2. Platform iOS. Name `Small Things Float`. Language **English (U.K.)**. Your bundle ID. SKU: anything, such as `stf-1`.
3. If the name is taken, add a few words, such as `Small Things Float: A Voyage`. A web search found no app with this name, but only this step proves it.

## 5. Upload the build
1. In Xcode choose **Any iOS Device (arm64)** at the top.
2. Product > **Archive**.
3. In the window that opens: **Distribute App** > **App Store Connect** > Upload.
4. It appears under TestFlight in App Store Connect once Apple has processed it.
5. For every later upload, raise the **Build** number by one.

## 6. Let your nephew play it early (TestFlight)
Invite a parent's Apple Account by email under TestFlight. They install the TestFlight app and play the real thing before it is public. External testers need a short beta review first.

## 7. Fill in the listing
All the text is in `store/LISTING.md`, already within Apple's limits.

- **Screenshots:** drag in `store/iphone-6.9` and `store/ipad-13`. The iPad set is required because the game runs on iPad.
- **App Privacy:** choose **Data Not Collected**. This is true: the game has no network code or analytics.
- **Age rating:** answer every question honestly. The game has no violence, gambling, chat, web access or purchases. It deals gently with a grandad's memory loss. Apple works out the rating.
- **Kids Category:** leave it off. It adds stricter rules, and children can still play without it.
- **Encryption:** already answered in the app.
- **Content rights:** the fonts and three.js are open source, with licences in the app. Everything else is original to this project.

## 8. UK only, and price
1. **Pricing and Availability**: choose Free or a price. A paid app also needs the Paid Apps agreement, bank and tax forms under Business.
2. Under availability, select only **United Kingdom** for a UK release.
3. App Store Connect may ask about EU trader status (Digital Services Act). It matters if you sell in the EU.

## 9. Submit
1. Attach your build to version 1.0, paste in the review notes, and add your phone number and email.
2. **Add for Review**, then **Submit**.
3. Choose manual release if you want to pick the day, such as a birthday.

## If Apple says no
Read the message, fix that one thing, reply in Resolution Center.

- **4.2 Minimum functionality:** the most likely objection, because the game is drawn by web technology inside a native app. Reply that it is a complete original game, fully offline, with a five-chapter story, haptics and on-device saves, and not a repackaged website.
- **2.1 Crash or bug:** ask which device, and test there.
- **2.3.3 Screenshots:** these are real gameplay. Retake them if you change how the game looks.

## No Mac?
- **Borrow one** for an afternoon. This is the easiest route.
- **Rent a cloud Mac** and follow the steps above.
- **GitHub's Macs:** `.github/workflows/ios.yml` is included but has never been run.
  1. Put this folder in a GitHub repository.
  2. Actions > iOS > Run workflow. The first job only checks that it compiles.
  3. To upload: App Store Connect > Users and Access > Integrations > create an API key with the Admin role. Add repository secrets `TEAM_ID`, `ASC_KEY_ID`, `ASC_ISSUER_ID` and `ASC_KEY_P8` (the key file's text). Treat that key like a password.
  4. Set your bundle ID in the project first, and do step 4 above, then run with Upload ticked.

## Changing the game
- **Every word of the story and the dedication** is in `web/src/story.js`. The dedication to Harzan is the first line, `DEDICATION`.
- **Colours, weather and difficulty** for each chapter are in the same file.
- Then, with Node installed: `cd web && npm install && npm run build`, and copy `web/dist/index.html` over `ios/SmallThingsFloat/Web/index.html`.
