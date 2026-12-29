# Form Pocket

Form Pocket is a Chrome extension for people who repeatedly enter the same details on web forms. Save answers such as your email, city, or job title once in your browser. When a form asks a matching question, Form Pocket shows the answer it would use. You choose which fields to fill and when to submit the form.

## Frontend preview

<img src="docs/popup.png" width="380" alt="Form Pocket toolbar popup with full name and city suggestions selected and the Fill selected button">

## Install in Chrome

1. On the [Form Pocket repository](https://github.com/Rishabh-afk-beep/form-pocket), click **Code → Download ZIP**. Extract the ZIP to a folder you can keep on your computer.
2. Open `chrome://extensions` in Chrome and turn on **Developer mode**.
3. Click **Load unpacked** and select the extracted folder that contains `manifest.json`. The **Form Pocket** card should appear in the extensions list.
4. Open Chrome's **Extensions** menu (the puzzle-piece icon) and select **Form Pocket**. You can also pin it for quicker access.

## Save your first answer

1. Open **Form Pocket → Edit profile**.
2. Find **Current employer** and enter your company name under **Your answer**. Under **Other keywords**, enter phrases a form might use, such as `current company, employer name`. The detail name itself also counts as a match.
3. Click **Save profile** and look for **Profile saved.** Use **Add a detail** to create entries for other questions you answer often.

## Save and attach a photo

1. Open **Edit profile**, click **Add a photo**, and choose a JPEG, PNG, or WebP file. Give it a detail name and keywords that match the upload prompt, such as `headshot`.
2. Check the preview and click **Save profile**. You can add another photo with its own name and keywords.

![Profile editor showing a saved avatar and its matching keywords](docs/profile.png)

3. On a form with a matching empty upload field, check the suggested filename and click **Fill** to attach it. Photo suggestions start unchecked. If the field specifies accepted formats, the photo must match one of them.

![Example form with a profile photo upload and an unchecked suggestion for avatar.png](docs/review.png)

## Fill a form

1. Open a web form in Chrome. If it was already open during installation, refresh the tab.
2. When an empty field matches a saved detail, a suggestions panel appears in the lower-right corner. For example, a field labeled **Employer name** should show the company name you saved above.
3. Review the suggested answers, uncheck any fields you want to fill yourself, and click the panel's **Fill** button. Check the answers on the form before submitting it yourself.

You can also open **Form Pocket** from the toolbar to review matches and click **Fill selected**. On a multi-step form, use **Scan again** after moving to the next step.

### If a field has no suggestion

- Check that the field is visible, editable, and empty. Form Pocket supports text, email, phone, URL, search, and number inputs, text areas, and single-select dropdowns. For a dropdown, the saved answer must match an available option's text or value.
- Add the form's wording to **Other keywords**, click **Save profile**, then return to the form and scan again. If two details match equally well, give the intended detail a more specific keyword.
