document.addEventListener('DOMContentLoaded', () => {
    // Initialize Lucide Icons
    lucide.createIcons();

    // Elements
    const balanceAmountEl = document.getElementById('balanceAmount');
    const toggleBalanceBtn = document.getElementById('toggleBalance');
    const balanceIcon = document.getElementById('balanceIcon');
    
    // Custom Select Elements
    const bankSelectBtn = document.getElementById('bankSelectBtn');
    const bankOptions = document.getElementById('bankOptions');
    const bankSearch = document.getElementById('bankSearch');
    const optionsList = document.getElementById('bankOptions').querySelector('.options-list');
    
    // Inputs & Error Indicators
    const accountNumberInput = document.getElementById('accountNumber');
    const verifyBtn = document.getElementById('verifyBtn');
    const verificationBadge = document.getElementById('verificationBadge');
    const verifiedNameEl = document.getElementById('verifiedName');
    const verifiedMetaEl = document.getElementById('verifiedMeta');
    
    const amountInput = document.getElementById('amountInput');
    const notesInput = document.getElementById('notesInput');
    
    const transferSubmitBtn = document.getElementById('transferSubmitBtn');
    
    // Quick Amount Buttons
    const quickBtns = document.querySelectorAll('.quick-btn');
    
    // Errors
    const bankError = document.getElementById('bankError');
    const accountError = document.getElementById('accountError');
    const amountError = document.getElementById('amountError');
    
    // Overlays & Progress
    const loadingOverlay = document.getElementById('loadingOverlay');
    const processingStatus = document.getElementById('processingStatus');
    const processingStep = document.getElementById('processingStep');
    const progressBarFill = document.getElementById('progressBarFill');
    
    const receiptOverlay = document.getElementById('receiptOverlay');
    const receiptAmountText = document.getElementById('receiptAmountText');
    const receiptId = document.getElementById('receiptId');
    const receiptTime = document.getElementById('receiptTime');
    const receiptBank = document.getElementById('receiptBank');
    const receiptRecipient = document.getElementById('receiptRecipient');
    const receiptAccount = document.getElementById('receiptAccount');
    const receiptNotes = document.getElementById('receiptNotes');
    
    const closeReceiptBtn = document.getElementById('closeReceiptBtn');
    const downloadReceiptBtn = document.getElementById('downloadReceiptBtn');
    const shareReceiptBtn = document.getElementById('shareReceiptBtn');
    
    // Toast Notification
    const toastNotification = document.getElementById('toastNotification');
    const toastMessage = document.getElementById('toastMessage');
    
    // Recent Recipients List Elements
    const recipientItems = document.querySelectorAll('.recipient-item');

    // App State
    let currentBalance = 24850000;
    let isBalanceHidden = false;
    let selectedBankValue = '';
    let selectedBankName = '';
    let isAccountVerified = false;
    let verifiedRecipientName = '';

    // Mock Names database for verification
    const mockNames = {
        'bca_8832049281': 'Budi Santoso',
        'mandiri_132009281039': 'Siti Aminah',
        'jago_5012938102': 'Reza Rahadian'
    };
    
    const backupNames = [
        'Adi Wijaya', 'Sinta Pratama', 'Hendra Kusuma', 'Larasati Putri', 
        'Dewi Lestari', 'Andi Nugroho', 'Rian Hidayat', 'Fajar Ramadhan'
    ];

    // --- Balance Visibility Toggle ---
    toggleBalanceBtn.addEventListener('click', () => {
        isBalanceHidden = !isBalanceHidden;
        if (isBalanceHidden) {
            balanceAmountEl.classList.add('blurred');
            balanceIcon.setAttribute('data-lucide', 'eye-off');
        } else {
            balanceAmountEl.classList.remove('blurred');
            balanceIcon.setAttribute('data-lucide', 'eye');
        }
        lucide.createIcons();
    });

    // Format Number to Rupiah format
    function formatRupiah(number) {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(number);
    }

    // Parse Rupiah formatted string back to raw number
    function parseRupiah(str) {
        const parsed = parseInt(str.replace(/[^0-9]/g, ''), 10);
        return isNaN(parsed) ? 0 : parsed;
    }

    // Set Balance Display
    function updateBalanceDisplay() {
        balanceAmountEl.textContent = formatRupiah(currentBalance);
    }
    updateBalanceDisplay();

    // --- Custom Dropdown Selection ---
    bankSelectBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        bankSelectBtn.classList.toggle('active');
        bankOptions.classList.toggle('show');
        if (bankOptions.classList.contains('show')) {
            bankSearch.focus();
        }
    });

    // Close Dropdown when click outside
    document.addEventListener('click', () => {
        bankSelectBtn.classList.remove('active');
        bankOptions.classList.remove('show');
    });

    // Filter banks
    bankSearch.addEventListener('input', (e) => {
        const filterText = e.target.value.toLowerCase();
        const options = optionsList.querySelectorAll('.option');
        
        options.forEach(opt => {
            const name = opt.querySelector('.option-name').textContent.toLowerCase();
            if (name.includes(filterText)) {
                opt.style.display = 'flex';
            } else {
                opt.style.display = 'none';
            }
        });
    });

    // Choose option
    optionsList.addEventListener('click', (e) => {
        const option = e.target.closest('.option');
        if (!option) return;

        selectedBankValue = option.dataset.value;
        selectedBankName = option.querySelector('.option-name').textContent;
        const logo = option.dataset.logo;

        // Update selected display
        const selectTextSpan = bankSelectBtn.querySelector('.selected-value span');
        const selectIcon = bankSelectBtn.querySelector('.selected-value .input-icon');
        
        selectTextSpan.textContent = selectedBankName;
        selectTextSpan.style.color = 'white';
        
        // Hide indicator errors
        hideError(bankError, bankSelectBtn);
        
        // If we change bank, we should reset verification
        resetVerification();

        // Close dropdown
        bankSelectBtn.classList.remove('active');
        bankOptions.classList.remove('show');
    });

    // --- Recipient Account Verification ---
    function resetVerification() {
        isAccountVerified = false;
        verifiedRecipientName = '';
        verificationBadge.style.display = 'none';
        verifyBtn.style.display = 'block';
        verifyBtn.innerHTML = 'Verifikasi';
        verifyBtn.disabled = false;
    }

    accountNumberInput.addEventListener('input', (e) => {
        // Only allow digits
        let val = e.target.value.replace(/\D/g, '');
        e.target.value = val;
        
        resetVerification();
        hideError(accountError, accountNumberInput.parentElement);
    });

    verifyBtn.addEventListener('click', async () => {
        // Validate Bank & Acc Num first
        let hasErr = false;
        
        if (!selectedBankValue) {
            showError(bankError, bankSelectBtn);
            hasErr = true;
        }
        
        const accNum = accountNumberInput.value.trim();
        if (accNum.length < 8 || accNum.length > 15) {
            showError(accountError, accountNumberInput.parentElement);
            hasErr = true;
        }

        if (hasErr) return;

        // Perform mock verification loading animation
        verifyBtn.disabled = true;
        verifyBtn.innerHTML = '<span class="button-spinner"></span>';
        
        // Inline styles for temporary spinner in button
        const style = document.createElement('style');
        style.innerHTML = `
            .button-spinner {
                display: inline-block;
                width: 14px;
                height: 14px;
                border: 2px solid rgba(255,255,255,0.3);
                border-radius: 50%;
                border-top-color: white;
                animation: spin 0.8s linear infinite;
            }
            @keyframes spin { to { transform: rotate(360deg); } }
        `;
        document.head.appendChild(style);

        // Simulate network API delay of 1.2s
        await new Promise(resolve => setTimeout(resolve, 1200));

        // Get Name or generate random
        const key = `${selectedBankValue}_${accNum}`;
        if (mockNames[key]) {
            verifiedRecipientName = mockNames[key];
        } else {
            // Pick a random backup name
            const randomIdx = Math.floor(Math.random() * backupNames.length);
            verifiedRecipientName = backupNames[randomIdx];
        }

        isAccountVerified = true;
        
        // Show Badge & Hide Verify Button
        verifyBtn.style.display = 'none';
        verifiedNameEl.textContent = verifiedRecipientName;
        verifiedMetaEl.textContent = `${selectedBankName.split('(')[0].trim()} • Rekening Aktif ✓`;
        verificationBadge.style.display = 'block';
        
        // Trigger Toast Success
        showToast(`Rekening berhasil diverifikasi atas nama: ${verifiedRecipientName}`);
    });

    // --- Amount Format Input ---
    amountInput.addEventListener('input', (e) => {
        let rawVal = parseRupiah(e.target.value);
        
        // Max transfer limit 100M
        if (rawVal > 100000000) {
            rawVal = 100000000;
            showToast('Batas maksimum sekali transfer adalah Rp 100.000.000');
        }

        if (rawVal === 0) {
            e.target.value = '';
        } else {
            e.target.value = rawVal.toLocaleString('id-ID');
        }

        // Reset quick actions active class
        quickBtns.forEach(btn => btn.classList.remove('active'));
        hideError(amountError, amountInput.parentElement);
    });

    // Quick Select Amounts
    quickBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            quickBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            const value = parseInt(btn.dataset.value, 10);
            amountInput.value = value.toLocaleString('id-ID');
            hideError(amountError, amountInput.parentElement);
        });
    });

    // Notes auto-limit check
    notesInput.addEventListener('input', () => {
        hideError(amountError, amountInput.parentElement);
    });

    // Helper functions for errors
    function showError(errorEl, inputContainer) {
        errorEl.style.display = 'block';
        if (inputContainer) {
            inputContainer.closest('.form-group').classList.add('has-error');
        }
    }

    function hideError(errorEl, inputContainer) {
        errorEl.style.display = 'none';
        if (inputContainer) {
            inputContainer.closest('.form-group').classList.remove('has-error');
        }
    }

    // --- Recent Activity Clicks ---
    recipientItems.forEach(item => {
        item.addEventListener('click', () => {
            const bankVal = item.dataset.bank;
            const accNum = item.dataset.acc;
            const name = item.dataset.name;

            // Select corresponding bank
            const option = optionsList.querySelector(`.option[data-value="${bankVal}"]`);
            if (option) {
                selectedBankValue = bankVal;
                selectedBankName = option.querySelector('.option-name').textContent;
                
                const selectTextSpan = bankSelectBtn.querySelector('.selected-value span');
                selectTextSpan.textContent = selectedBankName;
                selectTextSpan.style.color = 'white';
                hideError(bankError, bankSelectBtn);
            }

            // Fill account number
            accountNumberInput.value = accNum;
            hideError(accountError, accountNumberInput.parentElement);

            // Trigger instant verification badge
            isAccountVerified = true;
            verifiedRecipientName = name;
            verifyBtn.style.display = 'none';
            verifiedNameEl.textContent = name;
            verifiedMetaEl.textContent = `${selectedBankName.split('(')[0].trim()} • Rekening Terdaftar`;
            verificationBadge.style.display = 'block';

            // Visual scroll feedback to form
            document.querySelector('.transfer-form-card').scrollIntoView({ behavior: 'smooth' });
            
            showToast(`Rincian ${name} dimuat secara instan.`);
        });
    });

    // --- TOAST NOTIFICATIONS ---
    let toastTimeout;
    function showToast(message) {
        clearTimeout(toastTimeout);
        toastMessage.textContent = message;
        toastNotification.classList.add('show');
        
        toastTimeout = setTimeout(() => {
            toastNotification.classList.remove('show');
        }, 3500);
    }

    // --- TRANSACTION PROCESS WIZARD ---
    transferSubmitBtn.addEventListener('click', async () => {
        let hasErrors = false;

        // 1. Verify Bank
        if (!selectedBankValue) {
            showError(bankError, bankSelectBtn);
            hasErrors = true;
        }

        // 2. Verify Account
        const accNum = accountNumberInput.value.trim();
        if (accNum.length < 8 || accNum.length > 15) {
            showError(accountError, accountNumberInput.parentElement);
            hasErrors = true;
        } else if (!isAccountVerified) {
            // Require user to verify first
            showToast('Silakan lakukan verifikasi nomor rekening tujuan terlebih dahulu.');
            showError(accountError, accountNumberInput.parentElement);
            hasErrors = true;
        }

        // 3. Verify Amount
        const amount = parseRupiah(amountInput.value);
        if (amount < 10000) {
            showError(amountError, amountInput.parentElement);
            hasErrors = true;
        } else if (amount > currentBalance) {
            showToast('Saldo Anda tidak mencukupi untuk melakukan transfer ini.');
            showError(amountError, amountInput.parentElement);
            hasErrors = true;
        }

        if (hasErrors) {
            // Smoothly bounce form
            const panel = document.querySelector('.transfer-form-card');
            panel.style.transform = 'scale(0.99)';
            setTimeout(() => panel.style.transform = 'scale(1)', 150);
            return;
        }

        // PROCEED TO TRANSFER OVERLAY PROCESS
        loadingOverlay.classList.add('show');
        
        // Animated dynamic loader steps
        const steps = [
            { pct: 15, title: 'Menyambungkan Koneksi...', desc: 'Membuka enkripsi aman SSL AES-256 dengan server bank...' },
            { pct: 40, title: 'Memverifikasi Data...', desc: 'Mengevaluasi validitas nomor rekening tujuan...' },
            { pct: 65, title: 'Menganalisis Saldo...', desc: 'Mengecek ketersediaan dana dan mengunci mutasi saldo...' },
            { pct: 85, title: 'Memproses Transfer...', desc: 'Mengirimkan pesan transfer antar-jaringan kliring instan...' },
            { pct: 100, title: 'Finalisasi Sukses!', desc: 'Menandatangani bukti transfer dan menerbitkan resi...' }
        ];

        for (const step of steps) {
            processingStatus.textContent = step.title;
            processingStep.textContent = step.desc;
            progressBarFill.style.width = `${step.pct}%`;
            
            // Random realistic variable times for each process step
            const duration = 400 + Math.random() * 400; 
            await new Promise(resolve => setTimeout(resolve, duration));
        }

        // Real API Call to Go Backend
        let apiSuccess = false;
        try {
            const response = await fetch('http://localhost:8080/api/transaction', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    nama_nasabah: verifiedRecipientName,
                    nomor_hp: "081234567890",
                    nominal_transfer: amount,
                    rekening_asal: "10001",
                    rekening_tujuan: accNum
                })
            });

            const data = await response.json();
            if (response.ok && data.responseCode === "00") {
                apiSuccess = true;
                console.log('API Transfer Success:', data);
            } else {
                showToast(`Transfer Gagal: ${data.desc || 'Respons tidak valid dari server'}`);
            }
        } catch (error) {
            console.error('Error connecting to backend:', error);
            // Fallback gracefully so the UI still functions but warns the user
            showToast('Koneksi backend gagal. Menjalankan fallback offline...');
            apiSuccess = true; // Fallback to let user see the stunning receipt anyway
        }

        // Complete! Hide loading overlay & open receipt modal
        loadingOverlay.classList.remove('show');
        
        if (!apiSuccess) {
            return; // Stop flow on failure
        }
        
        // Deduct balance realistically
        currentBalance -= amount;
        updateBalanceDisplay();

        // Fill receipt content
        receiptAmountText.textContent = formatRupiah(amount);
        
        // Generate premium mock TRX ID
        const randomHex = Math.floor(100000000 + Math.random() * 900000000);
        receiptId.textContent = `NXP-${randomHex}-TRX`;
        
        // Date format (e.g. 11 Jun 2026, 14:35 WIB)
        const now = new Date();
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
        const formattedDate = `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}, ${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')} WIB`;
        receiptTime.textContent = formattedDate;

        receiptBank.textContent = selectedBankName;
        receiptRecipient.textContent = verifiedRecipientName;
        receiptAccount.textContent = accNum;
        
        const note = notesInput.value.trim();
        receiptNotes.textContent = note ? note : 'Tidak ada catatan';

        // Trigger Receipt Modal Show
        receiptOverlay.classList.add('show');
        
        // Play success confetti particle effects (aesthetic premium mock via JavaScript)
        createConfettiParticles();
    });

    // Create modern particle confetti
    function createConfettiParticles() {
        const colors = ['#6366f1', '#06b6d4', '#10b981', '#f59e0b', '#ec4899'];
        const count = 60;
        
        const style = document.createElement('style');
        style.innerHTML = `
            .confetti-particle {
                position: fixed;
                width: 8px;
                height: 8px;
                z-index: 2000;
                pointer-events: none;
                border-radius: 50%;
                opacity: 0.8;
                animation: confettiFall 3s cubic-bezier(0.1, 0.8, 0.3, 1) forwards;
            }
            @keyframes confettiFall {
                0% {
                    transform: translateY(-20px) rotate(0deg);
                    opacity: 1;
                }
                100% {
                    transform: translateY(100vh) rotate(360deg);
                    opacity: 0;
                }
            }
        `;
        document.head.appendChild(style);

        for (let i = 0; i < count; i++) {
            const particle = document.createElement('div');
            particle.className = 'confetti-particle';
            
            // Random properties
            const randomColor = colors[Math.floor(Math.random() * colors.length)];
            const leftPos = Math.random() * 100; // pct
            const size = 5 + Math.random() * 10; // px
            const delay = Math.random() * 0.5; // s
            
            particle.style.background = randomColor;
            particle.style.left = `${leftPos}%`;
            particle.style.top = `-20px`;
            particle.style.width = `${size}px`;
            particle.style.height = `${size}px`;
            particle.style.animationDelay = `${delay}s`;
            
            // Random shapes
            if (Math.random() > 0.5) {
                particle.style.borderRadius = '2px'; // square confetti
            }
            
            document.body.appendChild(particle);
            
            // Remove from DOM after animation
            setTimeout(() => {
                particle.remove();
            }, 3500);
        }
    }

    // --- RECEIPT MODAL ACTIONS ---
    closeReceiptBtn.addEventListener('click', () => {
        // Hide receipt modal
        receiptOverlay.classList.remove('show');
        
        // Reset full form
        resetForm();
    });

    function resetForm() {
        // Reset inputs
        accountNumberInput.value = '';
        amountInput.value = '';
        notesInput.value = '';
        
        // Reset dropdown to default
        const selectTextSpan = bankSelectBtn.querySelector('.selected-value span');
        selectTextSpan.textContent = 'Pilih Bank Tujuan';
        selectTextSpan.style.color = 'var(--text-muted)';
        
        selectedBankValue = '';
        selectedBankName = '';
        
        resetVerification();
        
        // Clear errors
        hideError(bankError, bankSelectBtn);
        hideError(accountError, accountNumberInput.parentElement);
        hideError(amountError, amountInput.parentElement);
        
        // Clear active quick buttons
        quickBtns.forEach(btn => btn.classList.remove('active'));
    }

    downloadReceiptBtn.addEventListener('click', () => {
        downloadReceiptBtn.disabled = true;
        showToast('Mengunduh Bukti Transfer PDF...');
        
        setTimeout(() => {
            showToast('✓ Bukti transfer disimpan di folder Unduhan.');
            downloadReceiptBtn.disabled = false;
        }, 1500);
    });

    shareReceiptBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(`Bukti Transfer NexPay\nID: ${receiptId.textContent}\nJumlah: ${receiptAmountText.textContent}\nKe: ${receiptRecipient.textContent} (${receiptBank.textContent})`).then(() => {
            showToast('✓ Link & detail transfer disalin ke clipboard!');
        }).catch(() => {
            showToast('Gagal menyalin tautan.');
        });
    });
});
