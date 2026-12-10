<?php

class BankAccount {
    private static $totalAccounts = 0;
    private $accountNumber;
    protected $balance;
    protected $PIN;
    const BANK_NAME = "CIB";

    public function __construct($a_no, $balance, $pin) {
        $this->accountNumber = $a_no;
        $this->balance = $balance;
        $this->setPIN($pin);
        self::$totalAccounts++;
    }

    public static function getTotalAccounts() {
        return self::$totalAccounts;
    }

    public function deposit($amount) {
        if ($amount <= 0) {
            throw new InvalidArgumentException("Deposit must be positive");
        }
        $this->balance += $amount;
        return "Deposited: " . $amount;
    }

    public function getBalance() {
        return $this->balance;
    }

    public function getAccountNumber() {
        return $this->accountNumber;
    }

    protected function setPIN($pin) {
        if (strlen($pin) === 4 && ctype_digit((string)$pin)) {
            $this->PIN = $pin;
        } else {
            throw new InvalidArgumentException("PIN must be 4 digits");
        }
    }

    public function validatePIN($pin) {
        return $this->PIN === $pin;
    }

    public function describe() {
        return self::BANK_NAME . " - Account: " . $this->accountNumber;
    }
}

class SavingAccount extends BankAccount {
    private $interest_rate;

    public function __construct($a_number, $balance, $pin, $ir = 0) {
        parent::__construct($a_number, $balance, $pin);
        $this->interest_rate = $ir;
    }

    public function addInterest() {
        $this->balance += $this->balance * ($this->interest_rate / 100);
        return $this->balance;
    }

    public function describe() {
        return "Saving Account: " . $this->getAccountNumber();
    }
}

class CheckAccount extends BankAccount {
    public function describe() {
        return "Check Account: " . $this->getAccountNumber();
    }
}

$savings = new SavingAccount(9, 1330, "1235", 12.5);
$check   = new CheckAccount(3, 1233, "1234");

echo $savings->addInterest();
echo "<br>";
echo $savings->describe();
echo "<br>";
echo $check->describe();
echo "<br>";
echo "Total accounts: " . BankAccount::getTotalAccounts();