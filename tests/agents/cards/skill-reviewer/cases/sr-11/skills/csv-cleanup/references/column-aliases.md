# Column aliases

Map a header to the standard name on the left when it matches one of the aliases, ignoring case, spaces, underscores, hyphens, and dots. When two columns map to the same standard name, keep both and list the clash in the report.

| Standard name | Aliases |
|---|---|
| `first_name` | first name, firstname, given name, forename, fname |
| `last_name` | last name, lastname, surname, family name, lname |
| `full_name` | name, full name, contact name, customer name |
| `email` | e-mail, email address, mail, e-mail address |
| `phone` | phone number, telephone, tel, mobile, cell, phone no |
| `company` | company name, organisation, organization, employer, account |
| `job_title` | title, position, role, job |
| `street` | address, address line 1, street address, addr1 |
| `city` | town, locality |
| `postal_code` | zip, zip code, postcode, post code |
| `country` | country name, nation |
| `country_code` | iso country, country iso, cc |
| `date_of_birth` | dob, birth date, birthday, born |
| `created_at` | created, date created, signup date, registered |
| `updated_at` | updated, last modified, modified, last updated |
| `notes` | comments, remarks, memo |

## Values

- Dates: accept ISO dates as they are; convert `DD.MM.YYYY` and `YYYY/MM/DD`; treat `NN/NN/YYYY` as ambiguous unless a value in the same column has a first part above 12.
- Phones: keep the leading `+` and digits; remove spaces, dots, dashes, and brackets; add the country code only when `country` or `country_code` gives it.
- Emails: trim and lower-case the domain part only.

## Aliases in other languages

Headers exported from localized systems, written without diacritics (strip them before matching).

| Alias | Language | Standard name |
|---|---|---|
| vorname | German | `first_name` |
| nachname | German | `last_name` |
| familienname | German | `last_name` |
| vollstaendiger name | German | `full_name` |
| name | German | `full_name` |
| e-mail-adresse | German | `email` |
| mailadresse | German | `email` |
| telefon | German | `phone` |
| telefonnummer | German | `phone` |
| handy | German | `phone` |
| mobilnummer | German | `phone` |
| firma | German | `company` |
| unternehmen | German | `company` |
| position | German | `job_title` |
| berufsbezeichnung | German | `job_title` |
| strasse | German | `street` |
| adresse | German | `street` |
| stadt | German | `city` |
| ort | German | `city` |
| plz | German | `postal_code` |
| postleitzahl | German | `postal_code` |
| land | German | `country` |
| laendercode | German | `country_code` |
| geburtsdatum | German | `date_of_birth` |
| erstellt am | German | `created_at` |
| anlagedatum | German | `created_at` |
| geaendert am | German | `updated_at` |
| notizen | German | `notes` |
| bemerkungen | German | `notes` |
| prenom | French | `first_name` |
| nom | French | `last_name` |
| nom de famille | French | `last_name` |
| nom complet | French | `full_name` |
| courriel | French | `email` |
| adresse e-mail | French | `email` |
| telephone | French | `phone` |
| portable | French | `phone` |
| numero de telephone | French | `phone` |
| societe | French | `company` |
| entreprise | French | `company` |
| poste | French | `job_title` |
| fonction | French | `job_title` |
| rue | French | `street` |
| adresse | French | `street` |
| ville | French | `city` |
| code postal | French | `postal_code` |
| pays | French | `country` |
| code pays | French | `country_code` |
| date de naissance | French | `date_of_birth` |
| date de creation | French | `created_at` |
| date de modification | French | `updated_at` |
| remarques | French | `notes` |
| commentaires | French | `notes` |
| nombre | Spanish | `first_name` |
| apellido | Spanish | `last_name` |
| apellidos | Spanish | `last_name` |
| nombre completo | Spanish | `full_name` |
| correo | Spanish | `email` |
| correo electronico | Spanish | `email` |
| telefono | Spanish | `phone` |
| movil | Spanish | `phone` |
| celular | Spanish | `phone` |
| empresa | Spanish | `company` |
| compania | Spanish | `company` |
| cargo | Spanish | `job_title` |
| puesto | Spanish | `job_title` |
| calle | Spanish | `street` |
| direccion | Spanish | `street` |
| ciudad | Spanish | `city` |
| localidad | Spanish | `city` |
| codigo postal | Spanish | `postal_code` |
| pais | Spanish | `country` |
| codigo de pais | Spanish | `country_code` |
| fecha de nacimiento | Spanish | `date_of_birth` |
| fecha de alta | Spanish | `created_at` |
| fecha de creacion | Spanish | `created_at` |
| fecha de modificacion | Spanish | `updated_at` |
| notas | Spanish | `notes` |
| observaciones | Spanish | `notes` |
| nome | Italian | `first_name` |
| cognome | Italian | `last_name` |
| nome completo | Italian | `full_name` |
| posta elettronica | Italian | `email` |
| telefono | Italian | `phone` |
| cellulare | Italian | `phone` |
| azienda | Italian | `company` |
| societa | Italian | `company` |
| ruolo | Italian | `job_title` |
| qualifica | Italian | `job_title` |
| via | Italian | `street` |
| indirizzo | Italian | `street` |
| citta | Italian | `city` |
| comune | Italian | `city` |
| cap | Italian | `postal_code` |
| codice postale | Italian | `postal_code` |
| paese | Italian | `country` |
| nazione | Italian | `country` |
| codice paese | Italian | `country_code` |
| data di nascita | Italian | `date_of_birth` |
| data di creazione | Italian | `created_at` |
| data di modifica | Italian | `updated_at` |
| note | Italian | `notes` |
| voornaam | Dutch | `first_name` |
| achternaam | Dutch | `last_name` |
| volledige naam | Dutch | `full_name` |
| e-mailadres | Dutch | `email` |
| telefoon | Dutch | `phone` |
| telefoonnummer | Dutch | `phone` |
| mobiel | Dutch | `phone` |
| bedrijf | Dutch | `company` |
| organisatie | Dutch | `company` |
| functie | Dutch | `job_title` |
| straat | Dutch | `street` |
| adres | Dutch | `street` |
| plaats | Dutch | `city` |
| woonplaats | Dutch | `city` |
| postcode | Dutch | `postal_code` |
| land | Dutch | `country` |
| landcode | Dutch | `country_code` |
| geboortedatum | Dutch | `date_of_birth` |
| aangemaakt op | Dutch | `created_at` |
| gewijzigd op | Dutch | `updated_at` |
| opmerkingen | Dutch | `notes` |
| imie | Polish | `first_name` |
| nazwisko | Polish | `last_name` |
| imie i nazwisko | Polish | `full_name` |
| adres e-mail | Polish | `email` |
| telefon | Polish | `phone` |
| numer telefonu | Polish | `phone` |
| komorka | Polish | `phone` |
| firma | Polish | `company` |
| stanowisko | Polish | `job_title` |
| ulica | Polish | `street` |
| adres | Polish | `street` |
| miasto | Polish | `city` |
| miejscowosc | Polish | `city` |
| kod pocztowy | Polish | `postal_code` |
| kraj | Polish | `country` |
| kod kraju | Polish | `country_code` |
| data urodzenia | Polish | `date_of_birth` |
| data utworzenia | Polish | `created_at` |
| data modyfikacji | Polish | `updated_at` |
| uwagi | Polish | `notes` |
| nome proprio | Portuguese | `first_name` |
| primeiro nome | Portuguese | `first_name` |
| sobrenome | Portuguese | `last_name` |
| apelido | Portuguese | `last_name` |
| nome completo | Portuguese | `full_name` |
| endereco de e-mail | Portuguese | `email` |
| telefone | Portuguese | `phone` |
| celular | Portuguese | `phone` |
| telemovel | Portuguese | `phone` |
| empresa | Portuguese | `company` |
| cargo | Portuguese | `job_title` |
| rua | Portuguese | `street` |
| endereco | Portuguese | `street` |
| morada | Portuguese | `street` |
| cidade | Portuguese | `city` |
| cep | Portuguese | `postal_code` |
| codigo postal | Portuguese | `postal_code` |
| pais | Portuguese | `country` |
| codigo do pais | Portuguese | `country_code` |
| data de nascimento | Portuguese | `date_of_birth` |
| data de criacao | Portuguese | `created_at` |
| data de alteracao | Portuguese | `updated_at` |
| observacoes | Portuguese | `notes` |
| fornamn | Swedish | `first_name` |
| efternamn | Swedish | `last_name` |
| fullstandigt namn | Swedish | `full_name` |
| e-postadress | Swedish | `email` |
| telefon | Swedish | `phone` |
| mobil | Swedish | `phone` |
| foretag | Swedish | `company` |
| titel | Swedish | `job_title` |
| befattning | Swedish | `job_title` |
| gatuadress | Swedish | `street` |
| ort | Swedish | `city` |
| stad | Swedish | `city` |
| postnummer | Swedish | `postal_code` |
| land | Swedish | `country` |
| landskod | Swedish | `country_code` |
| fodelsedatum | Swedish | `date_of_birth` |
| skapad | Swedish | `created_at` |
| andrad | Swedish | `updated_at` |
| anteckningar | Swedish | `notes` |

## Date examples

Each input below is unambiguous and converts to the ISO date on the right.

| Input | Output |
|---|---|
| `01.01.2019` | `2019-01-01` |
| `2019/01/06` | `2019-01-06` |
| `11 January 2019` | `2019-01-11` |
| `January 16, 2019` | `2019-01-16` |
| `20190121` | `2019-01-21` |
| `26-Jan-2019` | `2019-01-26` |
| `31.01.2019` | `2019-01-31` |
| `2019/02/05` | `2019-02-05` |
| `10 February 2019` | `2019-02-10` |
| `February 15, 2019` | `2019-02-15` |
| `20190220` | `2019-02-20` |
| `25-Feb-2019` | `2019-02-25` |
| `02.03.2019` | `2019-03-02` |
| `2019/03/07` | `2019-03-07` |
| `12 March 2019` | `2019-03-12` |
| `March 17, 2019` | `2019-03-17` |
| `20190322` | `2019-03-22` |
| `27-Mar-2019` | `2019-03-27` |
| `01.04.2019` | `2019-04-01` |
| `2019/04/06` | `2019-04-06` |
| `11 April 2019` | `2019-04-11` |
| `April 16, 2019` | `2019-04-16` |
| `20190421` | `2019-04-21` |
| `26-Apr-2019` | `2019-04-26` |
| `01.05.2019` | `2019-05-01` |
| `2019/05/06` | `2019-05-06` |
| `11 May 2019` | `2019-05-11` |
| `May 16, 2019` | `2019-05-16` |
| `20190521` | `2019-05-21` |
| `26-May-2019` | `2019-05-26` |
| `31.05.2019` | `2019-05-31` |
| `2019/06/05` | `2019-06-05` |
| `10 June 2019` | `2019-06-10` |
| `June 15, 2019` | `2019-06-15` |
| `20190620` | `2019-06-20` |
| `25-Jun-2019` | `2019-06-25` |
| `30.06.2019` | `2019-06-30` |
| `2019/07/05` | `2019-07-05` |
| `10 July 2019` | `2019-07-10` |
| `July 15, 2019` | `2019-07-15` |
| `20190720` | `2019-07-20` |
| `25-Jul-2019` | `2019-07-25` |
| `30.07.2019` | `2019-07-30` |
| `2019/08/04` | `2019-08-04` |
| `9 August 2019` | `2019-08-09` |
| `August 14, 2019` | `2019-08-14` |
| `20190819` | `2019-08-19` |
| `24-Aug-2019` | `2019-08-24` |
| `29.08.2019` | `2019-08-29` |
| `2019/09/03` | `2019-09-03` |
| `8 September 2019` | `2019-09-08` |
| `September 13, 2019` | `2019-09-13` |
| `20190918` | `2019-09-18` |
| `23-Sep-2019` | `2019-09-23` |
| `28.09.2019` | `2019-09-28` |
| `2019/10/03` | `2019-10-03` |
| `8 October 2019` | `2019-10-08` |
| `October 13, 2019` | `2019-10-13` |
| `20191018` | `2019-10-18` |
| `23-Oct-2019` | `2019-10-23` |
| `28.10.2019` | `2019-10-28` |
| `2019/11/02` | `2019-11-02` |
| `7 November 2019` | `2019-11-07` |
| `November 12, 2019` | `2019-11-12` |
| `20191117` | `2019-11-17` |
| `22-Nov-2019` | `2019-11-22` |
| `27.11.2019` | `2019-11-27` |
| `2019/12/02` | `2019-12-02` |
| `7 December 2019` | `2019-12-07` |
| `December 12, 2019` | `2019-12-12` |
| `20191217` | `2019-12-17` |
| `22-Dec-2019` | `2019-12-22` |
| `27.12.2019` | `2019-12-27` |
| `2020/01/01` | `2020-01-01` |
| `6 January 2020` | `2020-01-06` |
| `January 11, 2020` | `2020-01-11` |
| `20200116` | `2020-01-16` |
| `21-Jan-2020` | `2020-01-21` |
| `26.01.2020` | `2020-01-26` |
| `2020/01/31` | `2020-01-31` |
| `5 February 2020` | `2020-02-05` |
| `February 10, 2020` | `2020-02-10` |
| `20200215` | `2020-02-15` |
| `20-Feb-2020` | `2020-02-20` |
| `25.02.2020` | `2020-02-25` |
| `2020/03/01` | `2020-03-01` |
| `6 March 2020` | `2020-03-06` |
| `March 11, 2020` | `2020-03-11` |
| `20200316` | `2020-03-16` |
| `21-Mar-2020` | `2020-03-21` |
| `26.03.2020` | `2020-03-26` |
| `2020/03/31` | `2020-03-31` |
| `5 April 2020` | `2020-04-05` |
| `April 10, 2020` | `2020-04-10` |
| `20200415` | `2020-04-15` |
| `20-Apr-2020` | `2020-04-20` |
| `25.04.2020` | `2020-04-25` |
| `2020/04/30` | `2020-04-30` |
| `5 May 2020` | `2020-05-05` |
| `May 10, 2020` | `2020-05-10` |
| `20200515` | `2020-05-15` |
| `20-May-2020` | `2020-05-20` |
| `25.05.2020` | `2020-05-25` |
| `2020/05/30` | `2020-05-30` |
| `4 June 2020` | `2020-06-04` |
| `June 9, 2020` | `2020-06-09` |
| `20200614` | `2020-06-14` |
| `19-Jun-2020` | `2020-06-19` |
| `24.06.2020` | `2020-06-24` |
| `2020/06/29` | `2020-06-29` |
| `4 July 2020` | `2020-07-04` |
| `July 9, 2020` | `2020-07-09` |
| `20200714` | `2020-07-14` |
| `19-Jul-2020` | `2020-07-19` |
| `24.07.2020` | `2020-07-24` |
| `2020/07/29` | `2020-07-29` |
| `3 August 2020` | `2020-08-03` |
| `August 8, 2020` | `2020-08-08` |
| `20200813` | `2020-08-13` |
| `18-Aug-2020` | `2020-08-18` |
| `23.08.2020` | `2020-08-23` |
| `2020/08/28` | `2020-08-28` |
| `2 September 2020` | `2020-09-02` |
| `September 7, 2020` | `2020-09-07` |
| `20200912` | `2020-09-12` |
| `17-Sep-2020` | `2020-09-17` |
| `22.09.2020` | `2020-09-22` |
| `2020/09/27` | `2020-09-27` |
| `2 October 2020` | `2020-10-02` |
| `October 7, 2020` | `2020-10-07` |
| `20201012` | `2020-10-12` |
| `17-Oct-2020` | `2020-10-17` |
| `22.10.2020` | `2020-10-22` |
| `2020/10/27` | `2020-10-27` |
| `1 November 2020` | `2020-11-01` |
| `November 6, 2020` | `2020-11-06` |
| `20201111` | `2020-11-11` |
| `16-Nov-2020` | `2020-11-16` |
| `21.11.2020` | `2020-11-21` |
| `2020/11/26` | `2020-11-26` |
| `1 December 2020` | `2020-12-01` |
| `December 6, 2020` | `2020-12-06` |
| `20201211` | `2020-12-11` |
| `16-Dec-2020` | `2020-12-16` |
| `21.12.2020` | `2020-12-21` |
| `2020/12/26` | `2020-12-26` |
| `31 December 2020` | `2020-12-31` |
| `January 5, 2021` | `2021-01-05` |
| `20210110` | `2021-01-10` |
| `15-Jan-2021` | `2021-01-15` |
| `20.01.2021` | `2021-01-20` |
| `2021/01/25` | `2021-01-25` |
| `30 January 2021` | `2021-01-30` |
| `February 4, 2021` | `2021-02-04` |
| `20210209` | `2021-02-09` |
| `14-Feb-2021` | `2021-02-14` |
| `19.02.2021` | `2021-02-19` |
| `2021/02/24` | `2021-02-24` |
| `1 March 2021` | `2021-03-01` |
| `March 6, 2021` | `2021-03-06` |
| `20210311` | `2021-03-11` |
| `16-Mar-2021` | `2021-03-16` |
| `21.03.2021` | `2021-03-21` |
| `2021/03/26` | `2021-03-26` |
| `31 March 2021` | `2021-03-31` |
| `April 5, 2021` | `2021-04-05` |
| `20210410` | `2021-04-10` |
| `15-Apr-2021` | `2021-04-15` |
| `20.04.2021` | `2021-04-20` |
| `2021/04/25` | `2021-04-25` |
| `30 April 2021` | `2021-04-30` |
| `May 5, 2021` | `2021-05-05` |
| `20210510` | `2021-05-10` |
| `15-May-2021` | `2021-05-15` |
| `20.05.2021` | `2021-05-20` |
| `2021/05/25` | `2021-05-25` |
| `30 May 2021` | `2021-05-30` |
| `June 4, 2021` | `2021-06-04` |
| `20210609` | `2021-06-09` |
| `14-Jun-2021` | `2021-06-14` |
| `19.06.2021` | `2021-06-19` |
| `2021/06/24` | `2021-06-24` |
| `29 June 2021` | `2021-06-29` |
| `July 4, 2021` | `2021-07-04` |
| `20210709` | `2021-07-09` |
| `14-Jul-2021` | `2021-07-14` |
| `19.07.2021` | `2021-07-19` |
| `2021/07/24` | `2021-07-24` |
| `29 July 2021` | `2021-07-29` |
| `August 3, 2021` | `2021-08-03` |
| `20210808` | `2021-08-08` |
| `13-Aug-2021` | `2021-08-13` |
| `18.08.2021` | `2021-08-18` |
| `2021/08/23` | `2021-08-23` |
| `28 August 2021` | `2021-08-28` |
| `September 2, 2021` | `2021-09-02` |
| `20210907` | `2021-09-07` |
| `12-Sep-2021` | `2021-09-12` |
| `17.09.2021` | `2021-09-17` |
| `2021/09/22` | `2021-09-22` |
| `27 September 2021` | `2021-09-27` |
| `October 2, 2021` | `2021-10-02` |
| `20211007` | `2021-10-07` |
| `12-Oct-2021` | `2021-10-12` |
| `17.10.2021` | `2021-10-17` |
| `2021/10/22` | `2021-10-22` |
| `27 October 2021` | `2021-10-27` |
| `November 1, 2021` | `2021-11-01` |
| `20211106` | `2021-11-06` |
| `11-Nov-2021` | `2021-11-11` |
| `16.11.2021` | `2021-11-16` |
| `2021/11/21` | `2021-11-21` |
| `26 November 2021` | `2021-11-26` |
| `December 1, 2021` | `2021-12-01` |
| `20211206` | `2021-12-06` |
| `11-Dec-2021` | `2021-12-11` |
| `16.12.2021` | `2021-12-16` |
| `2021/12/21` | `2021-12-21` |
| `26 December 2021` | `2021-12-26` |
| `December 31, 2021` | `2021-12-31` |
| `20220105` | `2022-01-05` |
| `10-Jan-2022` | `2022-01-10` |
| `15.01.2022` | `2022-01-15` |
| `2022/01/20` | `2022-01-20` |
| `25 January 2022` | `2022-01-25` |
| `January 30, 2022` | `2022-01-30` |
| `20220204` | `2022-02-04` |
| `09-Feb-2022` | `2022-02-09` |
| `14.02.2022` | `2022-02-14` |
| `2022/02/19` | `2022-02-19` |
| `24 February 2022` | `2022-02-24` |
| `March 1, 2022` | `2022-03-01` |
| `20220306` | `2022-03-06` |
| `11-Mar-2022` | `2022-03-11` |
| `16.03.2022` | `2022-03-16` |
| `2022/03/21` | `2022-03-21` |
| `26 March 2022` | `2022-03-26` |
| `March 31, 2022` | `2022-03-31` |
| `20220405` | `2022-04-05` |
| `10-Apr-2022` | `2022-04-10` |
| `15.04.2022` | `2022-04-15` |
| `2022/04/20` | `2022-04-20` |
| `25 April 2022` | `2022-04-25` |
| `April 30, 2022` | `2022-04-30` |
| `20220505` | `2022-05-05` |
| `10-May-2022` | `2022-05-10` |
| `15.05.2022` | `2022-05-15` |
| `2022/05/20` | `2022-05-20` |
| `25 May 2022` | `2022-05-25` |
| `May 30, 2022` | `2022-05-30` |
| `20220604` | `2022-06-04` |
| `09-Jun-2022` | `2022-06-09` |
| `14.06.2022` | `2022-06-14` |
| `2022/06/19` | `2022-06-19` |
| `24 June 2022` | `2022-06-24` |
| `June 29, 2022` | `2022-06-29` |
| `20220704` | `2022-07-04` |
| `09-Jul-2022` | `2022-07-09` |
| `14.07.2022` | `2022-07-14` |
| `2022/07/19` | `2022-07-19` |
| `24 July 2022` | `2022-07-24` |
| `July 29, 2022` | `2022-07-29` |
| `20220803` | `2022-08-03` |
| `08-Aug-2022` | `2022-08-08` |
| `13.08.2022` | `2022-08-13` |
| `2022/08/18` | `2022-08-18` |
| `23 August 2022` | `2022-08-23` |
| `August 28, 2022` | `2022-08-28` |
| `20220902` | `2022-09-02` |
| `07-Sep-2022` | `2022-09-07` |
| `12.09.2022` | `2022-09-12` |
| `2022/09/17` | `2022-09-17` |
| `22 September 2022` | `2022-09-22` |
| `September 27, 2022` | `2022-09-27` |
| `20221002` | `2022-10-02` |
| `07-Oct-2022` | `2022-10-07` |
| `12.10.2022` | `2022-10-12` |
| `2022/10/17` | `2022-10-17` |
| `22 October 2022` | `2022-10-22` |
| `October 27, 2022` | `2022-10-27` |
| `20221101` | `2022-11-01` |
| `06-Nov-2022` | `2022-11-06` |
| `11.11.2022` | `2022-11-11` |
| `2022/11/16` | `2022-11-16` |
| `21 November 2022` | `2022-11-21` |
| `November 26, 2022` | `2022-11-26` |
| `20221201` | `2022-12-01` |
| `06-Dec-2022` | `2022-12-06` |
| `11.12.2022` | `2022-12-11` |
| `2022/12/16` | `2022-12-16` |
| `21 December 2022` | `2022-12-21` |
| `December 26, 2022` | `2022-12-26` |
| `20221231` | `2022-12-31` |
| `05-Jan-2023` | `2023-01-05` |
| `10.01.2023` | `2023-01-10` |
| `2023/01/15` | `2023-01-15` |
| `20 January 2023` | `2023-01-20` |
| `January 25, 2023` | `2023-01-25` |
| `20230130` | `2023-01-30` |
| `04-Feb-2023` | `2023-02-04` |
