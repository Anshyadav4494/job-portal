// Application Storage
let applications = JSON.parse(localStorage.getItem('jobApplications')) || [];

// Form Elements
const form = document.getElementById('jobApplicationForm');
const submitBtn = document.getElementById('submitBtn');
const successModal = document.getElementById('successModal');
const adminContent = document.getElementById('adminContent');

// File Upload Handlers
const fileInputs = {
    resume: document.getElementById('resume'),
    coverLetter: document.getElementById('coverLetter')
};

const filePreviews = {
    resume: document.getElementById('resumePreview'),
    coverLetter: document.getElementById('coverLetterPreview')
};

// File Upload Event Listeners
Object.keys(fileInputs).forEach(key => {
    const input = fileInputs[key];
    const preview = filePreviews[key];

    input.addEventListener('change', function (e) {
        handleFileUpload(e, preview, key);
    });

    // Drag and drop functionality
    const label = input.nextElementSibling;

    label.addEventListener('dragover', (e) => {
        e.preventDefault();
        label.style.borderColor = '#667eea';
        label.style.background = 'rgba(102, 126, 234, 0.1)';
    });

    label.addEventListener('dragleave', (e) => {
        e.preventDefault();
        label.style.borderColor = 'var(--input-border)';
        label.style.background = 'var(--input-bg)';
    });

    label.addEventListener('drop', (e) => {
        e.preventDefault();
        label.style.borderColor = 'var(--input-border)';
        label.style.background = 'var(--input-bg)';

        const files = e.dataTransfer.files;
        if (files.length > 0) {
            input.files = files;
            handleFileUpload({ target: input }, preview, key);
        }
    });
});

// Handle File Upload
function handleFileUpload(e, preview, fieldName) {
    const files = e.target.files;

    if (files.length === 0) {
        preview.classList.remove('active');
        preview.innerHTML = '';
        return;
    }

    preview.classList.add('active');
    preview.innerHTML = '';

    Array.from(files).forEach((file, index) => {
        // Validate file size (5MB for resume/cover letter, 10MB for portfolio)
        const maxSize = fieldName === 'portfolio' ? 10 * 1024 * 1024 : 5 * 1024 * 1024;

        if (file.size > maxSize) {
            alert(`File "${file.name}" is too large. Maximum size is ${maxSize / (1024 * 1024)}MB`);
            return;
        }

        const fileItem = document.createElement('div');
        fileItem.className = 'file-item';
        fileItem.innerHTML = `
            <span>✓ ${file.name} (${formatFileSize(file.size)})</span>
            <button type="button" class="file-remove" onclick="removeFile('${fieldName}', ${index})">×</button>
        `;
        preview.appendChild(fileItem);
    });
}

// Remove File
function removeFile(fieldName, index) {
    const input = fileInputs[fieldName];
    const preview = filePreviews[fieldName];

    // Create a new FileList without the removed file
    const dt = new DataTransfer();
    const files = Array.from(input.files);

    files.forEach((file, i) => {
        if (i !== index) {
            dt.items.add(file);
        }
    });

    input.files = dt.files;

    // Update preview
    if (input.files.length === 0) {
        preview.classList.remove('active');
        preview.innerHTML = '';
    } else {
        handleFileUpload({ target: input }, preview, fieldName);
    }
}

// Format File Size
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

// Form Submission
form.addEventListener('submit', async function (e) {
    e.preventDefault();

    // Validate at least one skill is selected
    const skills = Array.from(document.querySelectorAll('input[name="skills"]:checked'));
    if (skills.length === 0) {
        alert('Please select at least one skill');
        return;
    }

    // Show loading state
    submitBtn.classList.add('loading');
    submitBtn.disabled = true;
    const originalText = submitBtn.querySelector('.btn-text').textContent;
    submitBtn.querySelector('.btn-text').textContent = 'Submitting...';

    // Collect form data
    const formData = new FormData(form);
    const applicationData = {
        id: Date.now(),
        timestamp: new Date().toISOString(),
        personalInfo: {
            fullName: formData.get('fullName'),
            email: formData.get('email'),
            phone: formData.get('phone'),
            address: formData.get('address'),
            city: formData.get('city'),
            state: formData.get('state'),
            pincode: formData.get('pincode')
        },
        positionDetails: {
            position: formData.get('position'),
            department: formData.get('department'),
            employmentType: formData.get('employmentType'),
            expectedSalary: formData.get('expectedSalary')
        },
        qualifications: {
            education: formData.get('education'),
            experience: formData.get('experience'),
            skills: skills.map(s => s.value),
            additionalSkills: formData.get('additionalSkills')
        },
        additionalInfo: {
            availability: formData.get('availability'),
            relocate: formData.get('relocate'),
            referral: formData.get('referral'),
            coverMessage: formData.get('coverMessage'),
            newsletter: formData.get('newsletter') === 'on'
        },
        files: {}
    };

    // Handle file uploads - convert to base64 for storage
    try {
        if (fileInputs.resume.files.length > 0) {
            applicationData.files.resume = await fileToBase64(fileInputs.resume.files[0]);
            applicationData.files.resumeName = fileInputs.resume.files[0].name;
            applicationData.files.resumeType = fileInputs.resume.files[0].type;
        }

        if (fileInputs.coverLetter.files.length > 0) {
            applicationData.files.coverLetter = await fileToBase64(fileInputs.coverLetter.files[0]);
            applicationData.files.coverLetterName = fileInputs.coverLetter.files[0].name;
            applicationData.files.coverLetterType = fileInputs.coverLetter.files[0].type;
        }

        if (fileInputs.portfolio.files.length > 0) {
            applicationData.files.portfolio = [];
            applicationData.files.portfolioNames = [];
            applicationData.files.portfolioTypes = [];

            for (let i = 0; i < fileInputs.portfolio.files.length; i++) {
                const file = fileInputs.portfolio.files[i];
                applicationData.files.portfolio.push(await fileToBase64(file));
                applicationData.files.portfolioNames.push(file.name);
                applicationData.files.portfolioTypes.push(file.type);
            }
        }
    } catch (error) {
        console.error('Error processing files:', error);
        alert('Error processing uploaded files. Please try again.');
        submitBtn.classList.remove('loading');
        submitBtn.disabled = false;
        submitBtn.querySelector('.btn-text').textContent = originalText;
        return;
    }

    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Save to localStorage (backend simulation)
    applications.push(applicationData);
    localStorage.setItem('jobApplications', JSON.stringify(applications));

    // Reset loading state
    submitBtn.classList.remove('loading');
    submitBtn.disabled = false;
    submitBtn.querySelector('.btn-text').textContent = originalText;

    // Show success modal
    successModal.classList.add('active');

    // Reset form
    form.reset();
    Object.values(filePreviews).forEach(preview => {
        preview.classList.remove('active');
        preview.innerHTML = '';
    });

    // Update admin panel
    displayApplications();
});

// Convert File to Base64
function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
    });
}

// Close Modal
function closeModal() {
    successModal.classList.remove('active');
}

// Close modal when clicking outside
successModal.addEventListener('click', function (e) {
    if (e.target === successModal) {
        closeModal();
    }
});

// Toggle Admin Panel
function toggleAdminPanel() {
    adminContent.classList.toggle('active');
    if (adminContent.classList.contains('active')) {
        displayApplications();
    }
}

// Display Applications in Admin Panel
function displayApplications() {
    const applicationsList = document.getElementById('applicationsList');

    if (applications.length === 0) {
        applicationsList.innerHTML = `
            <div style="text-align: center; padding: 2rem; color: var(--text-secondary);">
                <p style="font-size: 3rem; margin-bottom: 1rem;">📭</p>
                <p>No applications submitted yet</p>
            </div>
        `;
        return;
    }

    applicationsList.innerHTML = applications.map((app, index) => `
        <div class="application-card">
            <h3>${app.personalInfo.fullName}</h3>
            <p><strong>Email:</strong> ${app.personalInfo.email}</p>
            <p><strong>Phone:</strong> ${app.personalInfo.phone}</p>
            <p><strong>Position:</strong> ${app.positionDetails.position}</p>
            <p><strong>Department:</strong> ${app.positionDetails.department}</p>
            <p><strong>Employment Type:</strong> ${app.positionDetails.employmentType}</p>
            <p><strong>Experience:</strong> ${app.qualifications.experience}</p>
            <p><strong>Education:</strong> ${app.qualifications.education}</p>
            <p><strong>Skills:</strong> ${app.qualifications.skills.join(', ')}</p>
            ${app.portfolioLink ? `<p><strong>Portfolio:</strong> <a href="${app.portfolioLink}" target="_blank" style="color: #667eea;">${app.portfolioLink}</a></p>` : ''}
            <p><strong>Submitted:</strong> ${new Date(app.timestamp).toLocaleString()}</p>
            <div style="margin-top: 1rem;">
                ${app.files.resume ? `<button class="download-btn" onclick="downloadFile(${index}, 'resume')">📄 Download Resume</button>` : ''}
                ${app.files.coverLetter ? `<button class="download-btn" onclick="downloadFile(${index}, 'coverLetter')">📝 Download Cover Letter</button>` : ''}
                <button class="download-btn" onclick="downloadApplicationData(${index})" style="background: var(--secondary-gradient);">💾 Download Full Data</button>
                <button class="download-btn" onclick="deleteApplication(${index})" style="background: linear-gradient(135deg, #f56565 0%, #c53030 100%);">🗑️ Delete</button>
            </div>
        </div>
    `).reverse().join('');
}

// Download File
function downloadFile(appIndex, fileType) {
    const app = applications[appIndex];

    if (!app.files[fileType]) {
        alert('File not found');
        return;
    }

    const base64Data = app.files[fileType];
    const fileName = app.files[`${fileType}Name`];

    // Create download link
    const link = document.createElement('a');
    link.href = base64Data;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// Download Portfolio Files
function downloadPortfolio(appIndex) {
    const app = applications[appIndex];

    if (!app.files.portfolio || app.files.portfolio.length === 0) {
        alert('No portfolio files found');
        return;
    }

    // Download each portfolio file
    app.files.portfolio.forEach((base64Data, index) => {
        const fileName = app.files.portfolioNames[index];
        const link = document.createElement('a');
        link.href = base64Data;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    });
}

// Download Application Data as JSON
function downloadApplicationData(appIndex) {
    const app = applications[appIndex];

    // Create a copy without base64 file data for readability
    const dataToDownload = {
        ...app,
        files: {
            resume: app.files.resumeName || 'Not provided',
            coverLetter: app.files.coverLetterName || 'Not provided'
        }
    };

    const dataStr = JSON.stringify(dataToDownload, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `application_${app.personalInfo.fullName.replace(/\s+/g, '_')}_${app.id}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

// Delete Application
function deleteApplication(appIndex) {
    if (confirm('Are you sure you want to delete this application?')) {
        applications.splice(appIndex, 1);
        localStorage.setItem('jobApplications', JSON.stringify(applications));
        displayApplications();
    }
}

// Form Validation - Real-time feedback
document.getElementById('email').addEventListener('blur', function () {
    const email = this.value;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (email && !emailRegex.test(email)) {
        this.style.borderColor = 'var(--error)';
    } else {
        this.style.borderColor = 'var(--input-border)';
    }
});

document.getElementById('phone').addEventListener('blur', function () {
    const phone = this.value;
    const phoneRegex = /^[0-9+\s-()]{10,}$/;

    if (phone && !phoneRegex.test(phone)) {
        this.style.borderColor = 'var(--error)';
    } else {
        this.style.borderColor = 'var(--input-border)';
    }
});

document.getElementById('pincode').addEventListener('input', function () {
    this.value = this.value.replace(/[^0-9]/g, '');
});

// Initialize - Load applications on page load
window.addEventListener('load', function () {
    displayApplications();

    // Add smooth scroll animation to form sections
    const formSections = document.querySelectorAll('.form-section');

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '0';
                entry.target.style.transform = 'translateY(20px)';

                setTimeout(() => {
                    entry.target.style.transition = 'all 0.6s ease';
                    entry.target.style.opacity = '1';
                    entry.target.style.transform = 'translateY(0)';
                }, 100);

                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1 });

    formSections.forEach(section => {
        observer.observe(section);
    });
});

// Keyboard shortcuts
document.addEventListener('keydown', function (e) {
    // Ctrl/Cmd + Enter to submit form
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        if (document.activeElement.tagName !== 'TEXTAREA') {
            form.dispatchEvent(new Event('submit', { cancelable: true }));
        }
    }

    // Escape to close modal or admin panel
    if (e.key === 'Escape') {
        if (successModal.classList.contains('active')) {
            closeModal();
        }
        if (adminContent.classList.contains('active')) {
            toggleAdminPanel();
        }
    }
});

// Export all applications
function exportAllApplications() {
    if (applications.length === 0) {
        alert('No applications to export');
        return;
    }

    const dataStr = JSON.stringify(applications, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `all_applications_${Date.now()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

// Clear all applications
function clearAllApplications() {
    if (confirm('Are you sure you want to delete ALL applications? This cannot be undone.')) {
        applications = [];
        localStorage.removeItem('jobApplications');
        displayApplications();
        alert('All applications have been deleted');
    }
}

console.log('%c🚀 Job Application Form Ready!', 'color: #667eea; font-size: 16px; font-weight: bold;');
console.log('%cAdmin Panel: Click the button in the bottom-right corner', 'color: #f5576c; font-size: 12px;');
