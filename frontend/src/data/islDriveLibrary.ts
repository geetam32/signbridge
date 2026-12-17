export interface IslDriveFolderEntry {
  srNo: number;
  folderName: string;
  link: string;
  isMaster?: boolean;
}

export const ISL_DRIVE_FOLDERS: IslDriveFolderEntry[] = [
  {
    srNo: 1,
    folderName: 'All Dictionary Videos',
    link: 'https://drive.google.com/drive/folders/1UPr4r1cupgNOOq9NH_uTsQnPSVEKco',
    isMaster: true,
  },
  { srNo: 2, folderName: 'A', link: 'https://drive.google.com/drive/folders/1nkI7lddegUWDvmGsmn68QkB5ikp5_3kt?usp=drive_link' },
  { srNo: 3, folderName: 'B', link: 'https://drive.google.com/drive/folders/1SG5qoWth0aI9fLzKs8Myv2LyMrq8jUh?usp=drive_link' },
  { srNo: 4, folderName: 'C', link: 'https://drive.google.com/drive/folders/1iZvUpDh5gtzoRmQKWAVfCOe8iWEjzS2S?usp=drive_link' },
  { srNo: 5, folderName: 'D', link: 'https://drive.google.com/drive/folders/1aQywSGpfHXOdM1pfs2rfqU3Y_ScLXRjh?usp=drive_link' },
  { srNo: 6, folderName: 'E', link: 'https://drive.google.com/drive/folders/13pJC91P8ligEXJh7ZcVbdOdBv8OM7ugw?usp=drive_link' },
  { srNo: 7, folderName: 'F', link: 'https://drive.google.com/drive/folders/1uwjIGhYqxYTURtWMEpmCc9NzV13uzS?usp=drive_link' },
  { srNo: 8, folderName: 'G', link: 'https://drive.google.com/drive/folders/1_jxELuDPMQb67NM6woqcdcn5QWd2mVeC?usp=drive_link' },
  { srNo: 9, folderName: 'H', link: 'https://drive.google.com/drive/folders/1BL9C7zyFAcRQgDsMCiIjsoFMbSvTCt?usp=drive_link' },
  { srNo: 10, folderName: 'I', link: 'https://drive.google.com/drive/folders/1K6eUYZLdCRh21Ecxx9wcsAJ3HP7jd4CI?usp=drive_link' },
  { srNo: 11, folderName: 'J', link: 'https://drive.google.com/drive/folders/198cCQXlwdAwmxabGVvXMZKQlnDclO37?usp=drive_link' },
  { srNo: 12, folderName: 'K', link: 'https://drive.google.com/drive/folders/1rXKlSTKyWJNqDL6lupJuufMUZW7Zunc?usp=drive_link' },
  { srNo: 13, folderName: 'L', link: 'https://drive.google.com/drive/folders/1MbKLv9fBdLUPE4PrSbSGBCnudtuKRTg?usp=drive_link' },
  { srNo: 14, folderName: 'M', link: 'https://drive.google.com/drive/folders/1qDHOYx4Eijrgo3cZHucMIlPRKgcK__8Z?usp=drive_link' },
  { srNo: 15, folderName: 'N', link: 'https://drive.google.com/drive/folders/1UUeBYdHraz86n9wgJG2HR4gfMuO6o8e?usp=drive_link' },
  { srNo: 16, folderName: 'O', link: 'https://drive.google.com/drive/folders/1FZVV2snPZAR9_ZcyXEo15cKgcVbMiUM?usp=drive_link' },
  { srNo: 17, folderName: 'P', link: 'https://drive.google.com/drive/folders/1hR6GnLjEj8_I5UPDJg3ZE0oQDzCnzXFy?usp=drive_link' },
  { srNo: 18, folderName: 'Q', link: 'https://drive.google.com/drive/folders/1Q6BYTJRyUElN6XCKrU9RXW2YzHGICPUA?usp=drive_link' },
  { srNo: 19, folderName: 'R', link: 'https://drive.google.com/drive/folders/1Zkr_CWPmeGFjmJRmjAlYubIVnFyb7o?usp=drive_link' },
  { srNo: 20, folderName: 'S', link: 'https://drive.google.com/drive/folders/1EQaicx76vWxgQwSosFQcAbrzgePEwPYN?usp=drive_link' },
  { srNo: 21, folderName: 'T', link: 'https://drive.google.com/drive/folders/1QcM74V2Q4OGRzDhZrP_ULHd5W4XgzmPw?usp=drive_link' },
  { srNo: 22, folderName: 'U', link: 'https://drive.google.com/drive/folders/1g9DxvHVMcoID1PhbvR8kJ5Mhq921hDcM?usp=drive_link' },
  { srNo: 23, folderName: 'V', link: 'https://drive.google.com/drive/folders/1hdhswMEW2FbBhi4GPgYsTBrhThpuSoNK?usp=drive_link' },
  { srNo: 24, folderName: 'W', link: 'https://drive.google.com/drive/folders/1JMWkAryDQ074isVeD0_umJfFHOhb3f6t?usp=drive_link' },
  { srNo: 25, folderName: 'X', link: 'https://drive.google.com/drive/folders/1t4mOWrTel2OXS76RX7b9X2Gf6MqmrFp?usp=drive_link' },
  { srNo: 26, folderName: 'Y', link: 'https://drive.google.com/drive/folders/1wiWGUBD_R_KobXRAE3Erpp7XUZrUuYNb?usp=drive_link' },
  { srNo: 27, folderName: 'Z', link: 'https://drive.google.com/drive/folders/1cTyPjYRqrBTG2cEHQNXd4oRGkp9HtY4M?usp=drive_link' },
];

export function extractDriveFolderId(url: string): string | null {
  const match = url.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  return match ? match[1] : null;
}
