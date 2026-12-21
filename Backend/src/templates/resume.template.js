// Dynamic values belong only in text nodes, never in CSS, URLs or attributes.
function escapeHtml(value) {
    return value.replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;")
}

function section(title, content) {
    return content ? `<section><h2>${title}</h2>${content}</section>` : ""
}

function entry(title, details, highlights = []) {
    const bullets = highlights.map(line => `<li>${escapeHtml(line)}</li>`).join("")
    return `<article>
        <h3>${escapeHtml(title)}</h3>
        ${details ? `<p class="details">${escapeHtml(details)}</p>` : ""}
        ${bullets ? `<ul>${bullets}</ul>` : ""}
    </article>`
}

function createResumeHtml(data) {
    const { email, phone, location, links = [], experience = [], projects = [], education = [] } = data
    const contact = [email, phone, location, ...links].filter(Boolean).join(" | ")
    const paragraph = value => value ? `<p>${escapeHtml(value)}</p>` : ""
    const jobs = experience.map(job => entry(job.role,
        [job.company, job.duration].filter(Boolean).join(" | "), job.highlights))
    const work = projects.map(project => entry(project.name,
        project.technologies?.join(", "), project.highlights))
    const studies = education.map(item => entry(item.degree,
        [item.institution, item.duration].filter(Boolean).join(" | ")))

    return `<!doctype html>
    <html lang="en">
    <head>
        <meta charset="utf-8">
        <meta http-equiv="Content-Security-Policy"
              content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
        <style>
            body { margin: 0; font: 10.5pt/1.4 Arial, sans-serif; color: #202832; overflow-wrap: anywhere; }
            header { text-align: center; }
            h1 { font-size: 24pt; margin: 0 0 3pt; line-height: 1.15; }
            header p, .details { color: #424f5d; font-size: 10pt; }
            h2 { font-size: 11pt; letter-spacing: 1pt; text-transform: uppercase;
                 border-bottom: 1px solid #8996a3; margin: 13pt 0 5pt; padding-bottom: 2pt; }
            h2, h3, .details { break-after: avoid; }
            h3 { font-size: 11pt; margin: 0; }
            article, li { break-inside: avoid; }
            article + article { margin-top: 7pt; }
            p { margin: 0; }
            ul { margin: 3pt 0 0; padding-left: 15pt; }
            li + li { margin-top: 2pt; }
        </style>
    </head>
    <body>
        <header><h1>${escapeHtml(data.fullName)}</h1>${paragraph(contact)}</header>
        ${section("Professional Summary", paragraph(data.summary))}
        ${section("Skills", paragraph(data.skills?.join(", ")))}
        ${section("Experience", jobs.join(""))}
        ${section("Projects", work.join(""))}
        ${section("Education", studies.join(""))}
        ${section("Certifications", paragraph(data.certifications?.join(" • ")))}
    </body>
    </html>`
}

module.exports = { createResumeHtml }
