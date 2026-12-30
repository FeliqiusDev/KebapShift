// The complete English counterpart to legal-privacy-de.ts.
export const privacyEN=`1. Privacy at a Glance

Protecting your personal data is important to us. This Privacy Policy explains what data is processed when you use Kebap Shift, why we need it and what rights you have.

Kebap Shift is a browser-based 3D simulation game in which you run a virtual kebab shop.

You do not need a personal account. You do not have to provide your real name, email address or telephone number to play the game normally.

When we provide the game, technical connection data, game sessions, saved games and your chosen preferences are processed.

We currently use no advertising networks and do not build personalized advertising profiles.

2. Data Controller

The controller for the purposes of the General Data Protection Regulation (GDPR) is:

@anbieter

@kontakt

@entwicklung

You can contact us at any time using the details above with privacy questions or to exercise your rights.

3. Purposes and Legal Bases of Processing

We process personal data where necessary to provide the game, manage game sessions, save progress, operate multiplayer and keep the service secure.

For technical operation, abuse prevention and the game features you use, we rely on Article 6(1)(f) GDPR.

Our legitimate interests are to provide the game reliably and securely while minimizing data use, deter manipulation and make the game available without personal registration.

Where processing is necessary to perform a usage contract with you, Article 6(1)(b) GDPR applies.

We comply with legal obligations under Article 6(1)(c) GDPR.

Where we obtain your consent, processing based on that consent takes place under Article 6(1)(a) GDPR.

4. Hosting and Technical Infrastructure

We use Cloudflare services to deliver and secure our website.

Cloudflare, Inc.
101 Townsend Street
San Francisco, CA 94107
USA

In particular, we use:

- Cloudflare Pages to deliver the website and game files
- Cloudflare Pages Functions to process game requests
- Cloudflare Workers as the underlying execution environment
- Cloudflare D1 to manage server-side game data
- Cloudflare network and security services

When you visit the website, technical information that may be processed includes:

- IP address
- Date and time of access
- Requested files and URLs
- Browser and device information
- Operating system
- Amount of data transferred
- Referrer URL, if transmitted
- HTTP status information
- Technical connection and security information

This processing is necessary to deliver the website, identify connection problems, fix errors and defend against attacks or abusive access.

The legal basis is Article 6(1)(f) GDPR.

We use technical operational metrics, such as the number of server requests and the processing time they require, to monitor whether the service is working properly.

Cloudflare Web Analytics is currently disabled.

The website is delivered over HTTPS.

More information:

https://www.cloudflare.com/privacypolicy/
https://www.cloudflare.com/cloudflare-customer-dpa/

5. International Data Transfers

According to the operator, Eastern Europe was chosen as the location region for the Cloudflare D1 database used by Kebap Shift. A location hint alone does not guarantee that processing is restricted to that region.

No binding European Union jurisdiction restriction is currently configured for the database. Additional read replicas are disabled.

Cloudflare operates a globally distributed network. Personal data may therefore also be processed outside the European Union and European Economic Area, particularly in the United States.

These transfers are subject to Articles 44 and following of the GDPR.

Where an applicable adequacy decision from the European Commission exists, the transfer is based on Article 45 GDPR.

This can include the EU–US Data Privacy Framework where it covers the recipient and the processing concerned.

For transfers without an applicable adequacy decision, Cloudflare's Data Processing Addendum provides in particular for the European Commission's Standard Contractual Clauses under Article 46 GDPR.

You can use our contact details to request information about the applicable safeguards and copies of them.

More information:

https://www.cloudflare.com/cloudflare-customer-dpa/
https://www.dataprivacyframework.gov/

6. Cookies and Local Storage

Kebap Shift uses technical storage mechanisms to manage game sessions and make selected preferences available.

6.1 Session Cookie

Name: __Host-kebap-session

Purpose: To link and secure a game session and authorize server-side game requests.

Retention: Up to 30 days from the time the cookie is set or renewed.

The cookie contains a technically generated session identifier. It is set or renewed when you start or load an online game or join as a guest. Saving the game and regular synchronization requests do not renew it.

The cookie uses the Secure, HttpOnly and SameSite=Strict attributes.

The identifier links game operations to the relevant session. It is not used for personalized advertising or cross-site advertising tracking.

6.2 Language Preferences

Storage mechanism: LocalStorage
Storage key: kebap.language

Your selected game language is stored so it is available the next time you visit.

6.3 Character Customization

Storage mechanism: LocalStorage
Storage key: kebap.look.1

Your virtual character's appearance settings are stored here if you enable the remember option. They include clothing and options for virtual skin tone, hairstyle, facial hair, glasses and eyes.

These preferences describe your virtual character. We do not ask for details of your actual appearance for this purpose.

6.4 Storage Duration and Management

Locally stored language and character preferences expire after 30 days.

You can remove cookies and locally stored site data through your browser settings.

Removing these data may reset your preferences or prevent continued use of an active game session.

Clearing browser data does not automatically delete game saves held on the server.

6.5 Legal Basis

Where storing or accessing information on your device is strictly necessary to provide a feature you have expressly requested, it takes place under Section 25(2), no. 2 of the German Telecommunications and Digital Services Data Protection Act (TDDDG).

Other storage or access that requires consent must be preceded by consent under Section 25(1) TDDDG.

Where personal data is processed, the GDPR legal bases described in this policy also apply.

7. Game Sessions and Saved Games

7.1 Server-Side Game Sessions

When you start or load a regular online game, a technical game session is created.

The following data may be processed in particular:

- Technically generated game and session identifiers
- Hash values of session identifiers and save codes
- Version and revision information
- Time of the last update
- In-game transactions and progress information
- Technical information used to verify game requests

This information is used to run the game correctly, associate saves with their sessions and prevent unauthorized or conflicting changes.

7.2 Manual and Automatic Saving

Kebap Shift lets you save your progress manually.

In eligible online sessions, the game also checks approximately every five minutes whether the state to be saved has changed.

If there have been changes, the game may automatically save your progress to the server.

A server-side save can therefore be created before you press the manual save button.

7.3 Stored Game Information

Depending on your progress, saved information includes in particular:

- Virtual game balance
- Progress and unlocked content
- The virtual character's position, appearance and unlocked outfits
- Virtual objects and inventory contents
- The state of the kitchen and virtual shop
- Orders and deliveries
- The state of doors, lights and furnishings
- Introduction and tutorial progress
- Other game parameters needed to restore progress

These data allow the game to be resumed and continued correctly.

7.4 Save Codes

An individual 32-character hexadecimal save code is used to restore a saved game.

When you save manually, the code is retrieved only at your request. It can be copied to the clipboard or displayed. Automatic saves do not transmit the save code.

To verify a save code, the server compares its hash against the hash stored in the database.

The saved-game database uses these hashes to match the code instead of storing the code in plain text.

No personal registration is required.

Under some circumstances, game information can be indirectly linked to a person through technical identifiers and connection information.

7.5 Protecting Your Save Code

Anyone with your valid code can import a copy of the saved game. Changes to the original require the associated browser session.

Keep your save code somewhere safe.

Do not publish it. Share it only with people you want to have access to your saved game.

If you lose the code, it may not be possible to recover the save.

7.6 Data Retention

Inactive technical game sessions are eligible for automated cleanup after 30 days without an update.

Cleanup is triggered by requests. As a result, actual deletion may occur later.

Persistent game saves currently have no automatic expiry.

They remain available for resuming play even after a longer period of inactivity.

The game currently has no direct feature to delete server-side saves.

You can request deletion at {{email}}.

Please do not email your complete save code without being asked. We will first explain how to identify the relevant save securely.

After deletion from the active database, the data may temporarily remain in technical recovery history.

Depending on the plan, Cloudflare D1's recovery feature covers seven or 30 days.

Processing takes place for the purposes and on the applicable legal bases set out in Section 3.

8. Multiplayer Mode

Kebap Shift lets you share a virtual game room with one other person.

To provide multiplayer, we process information including:

- The six-digit room or join code
- Technical room and player identifiers
- Information linking the host and guest to the room
- Virtual positions and movements
- Game actions and interactions
- The shared game state
- Technical timestamps used to manage the connection

Other participants in the same room receive the game information needed to play together.

A room code allows someone to join an available room. Only share it with people you want to play with.

Technical room validity is renewed regularly while the connection is active.

Without renewal, the room expires after approximately 25 seconds and the guest's association with the room after approximately 12 seconds.

Disabling multiplayer deletes the room if the server request succeeds. Expired room data can remain in the database until cleanup runs when a new room is opened.

Game information included in a save follows the retention rules described for saved games.

Processing provides the multiplayer feature you are using and keeps the shared game synchronized.

The legal basis is Article 6(1)(f) GDPR, or Article 6(1)(b) GDPR where processing is necessary to perform a contract.

9. Abuse Prevention and Rate Limiting

We limit the rate of requests to protect the game server from excessive or abusive traffic.

To create a hash value, your IP address may be processed together with the requested server operation and a short time window.

The data stored for this purpose include the hash, a request counter and an expiration time.

Each window lasts one minute. Counter entries become eligible for cleanup after approximately one to two minutes.

Technical cleanup depends on requests, so entries can remain in the database longer.

This feature serves solely to protect the technical infrastructure and prevent abuse.

The legal basis is Article 6(1)(f) GDPR.

10. Advertising and External Services

Kebap Shift currently uses no external advertising networks or personalized advertising tracking.

In particular, we do not embed ads from Google AdSense, Google Ads or comparable advertising providers.

Cloudflare Web Analytics, Google Analytics, Meta Pixel and TikTok Pixel are not currently part of the game.

The Three.js library is delivered with the game code from our own website.

The game interface does not download external fonts from font providers.

The game makes no active connection to ChatGPT or an OpenAI API during normal operation.

LieferAli is a fictional courier. Order pickup is simulated within the game. The game data needed for this feature is processed as part of the game operation described in this policy.

11. Contacting Us

If you contact us by email or telephone, we process the information you provide to handle your inquiry.

This may include your name, email address, telephone number, message contents and information about your save that you choose to share.

The legal basis is Article 6(1)(f) GDPR.

Our legitimate interest is to respond to inquiries and provide technical support.

Article 6(1)(b) GDPR may apply to inquiries concerning a contract.

Where we handle statutory data protection requests, processing takes place under Article 6(1)(c) GDPR.

We delete the data after the matter is resolved unless a statutory retention obligation or another lawful reason requires keeping it longer.

12. Children and Young People

Kebap Shift is intended for a general audience and can also be played by children and young people.

No personal registration is required.

Do not share private information such as your full name, home address, phone number or other personal details with strangers.

If you are unsure, ask a parent or another person with parental responsibility for help.

Where processing relies on consent and the conditions of Article 8 GDPR apply, the statutory requirements for consent by children and persons with parental responsibility apply.

13. Recipients of Personal Data

The following categories of recipient may receive access to data in connection with the processing described above:

- People responsible for technical maintenance
- Hosting and infrastructure providers
- Cloudflare and its subprocessors
- Other participants in a shared game room, to the extent necessary
- Email and telecommunications providers when you contact us
- Authorities and public bodies where required by law

Data is disclosed only for the purposes outlined in this policy and in accordance with applicable data protection law.

14. General Data Retention

Where this policy does not give a more specific period, we retain data for as long as needed for the relevant processing purpose.

We take into account technical necessity, troubleshooting, game security, statutory retention obligations and the establishment, exercise or defense of legal claims.

Technical connection data is processed to handle the relevant request. Logs may need to be retained longer to analyze errors or investigate specific security incidents.

When the processing purpose no longer applies and there is no further legal basis, personal data is deleted or anonymized.

15. Your Data Protection Rights

Subject to the applicable statutory conditions, you have these rights:

- Access to your personal data under Article 15 GDPR
- Rectification of inaccurate data under Article 16 GDPR
- Erasure of personal data under Article 17 GDPR
- Restriction of processing under Article 18 GDPR
- Data portability under Article 20 GDPR
- Objection to processing under Article 21 GDPR
- Withdrawal of consent under Article 7(3) GDPR
- Lodging a complaint with a data protection supervisory authority under Article 77 GDPR

You can contact us at {{email}} at any time to exercise your rights.

Since the game does not require personal registration, we may be unable to link a saved game directly to you.

In that case, you can provide additional information to help us identify the save securely.

Article 11 GDPR continues to apply.

16. Right to Object

Where we process personal data under Article 6(1)(e) or (f) GDPR, you have the right to object at any time on grounds relating to your particular situation.

We will then stop processing the data concerned unless we can demonstrate compelling legitimate grounds overriding your interests, rights and freedoms, or unless the processing is for the establishment, exercise or defense of legal claims.

You can send an objection to {{email}}.

17. Withdrawal of Consent

You can withdraw consent at any time with effect for the future.

This does not affect the lawfulness of processing that took place before withdrawal.

18. Right to Lodge a Complaint

You have the right to lodge a complaint with a data protection supervisory authority if you believe that processing of your personal data infringes data protection law.

In particular, you can contact the authority where you usually live, work, or where the alleged infringement took place.

The authority responsible for our location is:

Landesbeauftragte für Datenschutz und Informationsfreiheit
Nordrhein-Westfalen (LDI NRW)

Email: poststelle@ldi.nrw.de
Website: https://www.ldi.nrw.de/
Contact: https://www.ldi.nrw.de/kontakt

19. Requirement to Provide Data

You do not need to provide personal contact information to play the game normally.

Processing certain connection information, session identifiers and game data is technically necessary to operate the online game.

Without it, we may be unable to provide some features or the online game as a whole.

Using multiplayer is optional.

20. Automated Decision-Making and Profiling

We do not make decisions based solely on automated processing within the meaning of Article 22 GDPR that have legal effects on you or similarly significantly affect you.

In-game calculations, orders, economic simulations and virtual events relate solely to gameplay.

21. Changes to This Privacy Policy

We may update this Privacy Policy if legal requirements, technical features or the services we use change.

The current version is available from the main menu and pause menu of Kebap Shift.`
